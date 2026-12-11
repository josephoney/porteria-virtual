import { useEffect, useMemo, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker, NavigationControl, type MapMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// Publica el worker de MapLibre antes de crear el mapa (ver el módulo).
import '../../lib/maplibre-worker';
import { cleanPlaceName, placeLabel } from '@porteria/shared';
import { COUNTRIES } from '../../lib/countries';
import { Button } from './button';
import { Input } from './input';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
/** Vista general de Bogotá mientras la comunidad no tiene coordenadas ni país. */
const FALLBACK_CENTER: [number, number] = [-74.0721, 4.711];
const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';
const SEARCH_MIN_CHARS = 3;
const SEARCH_DEBOUNCE_MS = 600;
const REVERSE_DEBOUNCE_MS = 400;
const MAP_LOAD_TIMEOUT_MS = 8000;
/** Zoom de país: entra completo sin perderse en una sola ciudad. */
const COUNTRY_ZOOM = 5;

type Place = {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
};

type Point = { lat: number; lng: number };

/** Lo que el mapa reporta para un punto; el formulario lo usa para completar el perfil. */
export type PickedAddress = {
  address?: string;
  municipality?: string;
  department?: string;
  country?: string;
};

type NominatimAddress = {
  road?: string;
  house_number?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
  region?: string;
  province?: string;
  country?: string;
  country_code?: string;
};

type LocationPickerProps = {
  latitude: string;
  longitude: string;
  /** País visible del formulario; sin coordenadas, el mapa arranca en él. */
  country?: string;
  onChange: (next: { latitude: string; longitude: string } | null) => void;
  /** Municipio, departamento y país que reporta el mapa para el punto elegido. */
  onAddressResolved?: (address: PickedAddress) => void;
  disabled?: boolean;
};

function parsePoint(latitude: string, longitude: string): Point | null {
  if (!latitude.trim() || !longitude.trim()) return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

function formatCoordinate(value: number): string {
  return value.toFixed(6);
}

/** Nombres que el mapa o el navegador usan y no coinciden con el catálogo. */
const COUNTRY_ALIASES: Record<string, string> = {
  chequia: 'República Checa',
  'timor-leste': 'Timor Oriental',
  'ciudad del vaticano': 'Vaticano',
  türkiye: 'Turquía',
  turkiye: 'Turquía',
  "côte d'ivoire": 'Costa de Marfil',
  swazilandia: 'Esuatini',
};

/** El país del formulario (nombre español) que corresponde a la respuesta del mapa. */
function matchCountry(address: NominatimAddress): string | undefined {
  const candidates = [address.country];
  if (address.country_code) {
    try {
      const intl = new Intl.DisplayNames(['es'], { type: 'region' }).of(
        address.country_code.toUpperCase(),
      );
      if (intl) candidates.push(intl);
    } catch {
      // Navegador sin Intl.DisplayNames: queda el nombre que mandó el mapa.
    }
  }
  const found = COUNTRIES.find((country) =>
    candidates.some((candidate) => candidate?.toLowerCase() === country.toLowerCase()),
  );
  if (found) return found;
  for (const candidate of candidates) {
    const alias = candidate ? COUNTRY_ALIASES[candidate.toLowerCase()] : undefined;
    if (alias) return alias;
  }
  return undefined;
}

/** Lo que se puede completar del formulario con un punto del mapa. */
function addressFromNominatim(address?: NominatimAddress): PickedAddress | null {
  if (!address) return null;
  // OSM agrega la categoría al nombre del asentamiento ("Bogotá ciudad"):
  // al perfil llega sólo el nombre.
  const municipality = cleanPlaceName(
    address.city ?? address.town ?? address.village ?? address.municipality ?? address.county ?? '',
  );
  const department = cleanPlaceName(address.state ?? address.region ?? address.province ?? '');
  const country = matchCountry(address);
  // Dirección inversa: la vía y su número alcanzan para el campo Dirección.
  const street = [address.road, address.house_number].filter(Boolean).join(' ').trim();

  const picked: PickedAddress = {};
  if (street) picked.address = street;
  if (municipality) picked.municipality = municipality;
  if (department) picked.department = department;
  if (country) picked.country = country;
  return Object.keys(picked).length > 0 ? picked : null;
}

/**
 * Mapa para fijar la ubicación de una comunidad. Escribe latitud y longitud con
 * seis decimales (la precisión de `numeric(9,6)`); los inputs numéricos del
 * formulario siguen siendo la vía accesible y editable, y el mapa sólo ayuda.
 */
export function LocationPicker({
  latitude,
  longitude,
  country,
  onChange,
  onAddressResolved,
  disabled = false,
}: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const pointRef = useRef<Point | null>(null);
  const onChangeRef = useRef(onChange);
  const onAddressRef = useRef(onAddressResolved);
  const reverseTimerRef = useRef<number | null>(null);
  const reverseControllerRef = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [searchState, setSearchState] = useState<'idle' | 'searching' | 'failed'>('idle');
  /** Ciudad que reportó el mapa para el último punto elegido. */
  const [resolved, setResolved] = useState<string | null>(null);

  const point = useMemo(() => parsePoint(latitude, longitude), [latitude, longitude]);
  pointRef.current = point;
  onChangeRef.current = onChange;
  onAddressRef.current = onAddressResolved;

  function clearPendingReverse() {
    if (reverseTimerRef.current) {
      window.clearTimeout(reverseTimerRef.current);
      reverseTimerRef.current = null;
    }
    reverseControllerRef.current?.abort();
    reverseControllerRef.current = null;
  }

  /** Pide al mapa la ciudad/departamento/país del punto; si falla, todo queda como está. */
  async function resolveAddress(lat: number, lng: number, controller: AbortController) {
    try {
      const url = new URL(REVERSE_URL);
      url.searchParams.set('lat', formatCoordinate(lat));
      url.searchParams.set('lon', formatCoordinate(lng));
      url.searchParams.set('format', 'jsonv2');
      // Zoom de edificio: hace falta la vía para la dirección inversa.
      url.searchParams.set('zoom', '18');
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('accept-language', 'es');
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return;
      const body = (await response.json()) as { address?: NominatimAddress };
      const picked = addressFromNominatim(body.address);
      if (picked) {
        onAddressRef.current?.(picked);
        setResolved(placeLabel(picked));
      }
    } catch {
      // Sin red o búsqueda cancelada: el mapa y los inputs numéricos ya sirven.
    }
  }

  function scheduleReverse(lat: number, lng: number) {
    if (!onAddressRef.current) return;
    clearPendingReverse();
    reverseTimerRef.current = window.setTimeout(() => {
      const controller = new AbortController();
      reverseControllerRef.current = controller;
      void resolveAddress(lat, lng, controller);
    }, REVERSE_DEBOUNCE_MS);
  }

  function applyPoint(lat: number, lng: number) {
    onChangeRef.current({
      latitude: formatCoordinate(lat),
      longitude: formatCoordinate(lng),
    });
    // Elegir un punto en el mapa completa municipio, departamento y país.
    scheduleReverse(lat, lng);
  }

  useEffect(
    () => () => {
      clearPendingReverse();
    },
    [],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const start = pointRef.current;
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: STYLE_URL,
        center: start ? [start.lng, start.lat] : FALLBACK_CENTER,
        zoom: start ? 14 : 11,
        attributionControl: { compact: true },
      });
    } catch {
      // Sin WebGL no hay mapa; el formulario sigue con los inputs numéricos.
      setStatus('failed');
      return;
    }
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');

    const timeout = window.setTimeout(() => {
      if (!map.isStyleLoaded()) setStatus('failed');
    }, MAP_LOAD_TIMEOUT_MS);

    map.on('load', () => {
      window.clearTimeout(timeout);
      setStatus('ready');
    });
    map.on('error', () => {
      // Un tile o glyph suelto no debe tumbar la sección: sólo reportamos fallo
      // si el estilo todavía no cargó.
      if (!map.isStyleLoaded()) {
        window.clearTimeout(timeout);
        setStatus('failed');
      }
    });
    map.on('click', (event: MapMouseEvent) => {
      applyPoint(event.lngLat.lat, event.lngLat.lng);
    });

    return () => {
      window.clearTimeout(timeout);
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // El mapa se crea una sola vez; la posición se sincroniza en el efecto de `point`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!point) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    if (!markerRef.current) {
      const element = document.createElement('div');
      element.className = 'size-4 rounded-full bg-primary shadow-md ring-4 ring-primary/25';
      const marker = new Marker({ element, draggable: true });
      marker.setLngLat([point.lng, point.lat]).addTo(map);
      marker.on('dragend', () => {
        const next = marker.getLngLat();
        applyPoint(next.lat, next.lng);
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat([point.lng, point.lat]);
    }

    if (map.isStyleLoaded()) {
      map.easeTo({
        center: [point.lng, point.lat],
        zoom: Math.max(map.getZoom(), 14),
        duration: 350,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [point]);

  useEffect(() => {
    if (!point) setResolved(null);
  }, [point]);

  useEffect(() => {
    const map = mapRef.current;
    const name = country?.trim();
    if (!map || !name || point) return;

    // Sin coordenadas, el mapa arranca en el país elegido; si el país no se
    // encuentra, se queda en la vista inicial.
    const controller = new AbortController();
    (async () => {
      try {
        const url = new URL(SEARCH_URL);
        url.searchParams.set('q', name);
        url.searchParams.set('format', 'jsonv2');
        url.searchParams.set('limit', '1');
        url.searchParams.set('featureType', 'country');
        url.searchParams.set('accept-language', 'es');
        const response = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) return;
        const body = (await response.json()) as Place[];
        const first = body[0];
        if (!first) return;
        const lat = Number(first.lat);
        const lng = Number(first.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        map.jumpTo({ center: [lng, lat], zoom: COUNTRY_ZOOM });
      } catch {
        // País sin conexión o búsqueda cancelada: se mantiene la vista inicial.
      }
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country, point]);

  useEffect(() => {
    const term = query.trim();
    if (term.length < SEARCH_MIN_CHARS) {
      setResults([]);
      setSearchState('idle');
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearchState('searching');
      try {
        const url = new URL(SEARCH_URL);
        url.searchParams.set('q', term);
        url.searchParams.set('format', 'jsonv2');
        url.searchParams.set('limit', '5');
        url.searchParams.set('accept-language', 'es');
        const response = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) throw new Error('search_failed');
        const body = (await response.json()) as Place[];
        setResults(body);
        setSearchState('idle');
      } catch {
        if (!controller.signal.aborted) {
          setResults([]);
          setSearchState('failed');
        }
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function selectPlace(place: Place) {
    const lat = Number(place.lat);
    const lng = Number(place.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    applyPoint(lat, lng);
    setQuery('');
    setResults([]);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Ubicación</p>
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar dirección o lugar"
          aria-label="Buscar la comunidad por dirección o lugar"
          disabled={disabled}
          className="w-full sm:w-64"
        />
      </div>

      <div className="relative h-[210px] overflow-hidden rounded-xl border border-border bg-muted/60 sm:h-[260px]">
        <div ref={containerRef} className="size-full" />

        {status === 'loading' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
            Cargando mapa…
          </div>
        )}
        {status === 'failed' && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted/90 p-4 text-center text-xs text-muted-foreground">
            No se pudo cargar el mapa. Podés escribir las coordenadas debajo.
          </div>
        )}

        {results.length > 0 && (
          <ul className="absolute inset-x-2 top-2 z-10 max-h-40 overflow-auto rounded-lg border border-border bg-popover p-1 shadow-lg">
            {results.map((place) => (
              <li key={place.place_id}>
                <button
                  type="button"
                  onClick={() => selectPlace(place)}
                  className="w-full rounded-md px-2 py-1.5 text-left text-xs text-popover-foreground transition-colors hover:bg-muted"
                >
                  <span className="block font-medium">
                    {place.name ?? place.display_name.split(',')[0]}
                  </span>
                  <span className="block truncate text-muted-foreground">{place.display_name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="text-xs text-muted-foreground">
          {point
            ? `Latitud ${formatCoordinate(point.lat)} · Longitud ${formatCoordinate(point.lng)}${
                resolved ? ` · ${resolved}` : ''
              }`
            : 'Sin ubicación: el Inicio de la app mostrará sólo día y hora.'}
        </p>
        <div className="flex items-center gap-2">
          {searchState === 'searching' && (
            <span className="text-xs text-muted-foreground">Buscando…</span>
          )}
          {searchState === 'failed' && (
            <span className="text-xs text-destructive">
              No se pudo buscar. Fijá el punto en el mapa.
            </span>
          )}
          {point && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                clearPendingReverse();
                onChangeRef.current(null);
              }}
              disabled={disabled}
            >
              Quitar ubicación
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
