import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// Publica el worker de MapLibre antes de crear el mapa (ver el módulo).
import '@/lib/maplibre-worker';
import { cn } from '@/lib/utils';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
/** Zoom de barrio: alcanza para reconocer el entorno sin perder el punto. */
const PREVIEW_ZOOM = 15;

type LocationMapPreviewProps = {
  latitude: number;
  longitude: number;
  /** Texto accesible del contenedor, que no recibe interacción. */
  label?: string;
  className?: string;
};

/**
 * Vista previa de la ubicación guardada de una comunidad.
 *
 * Reutiliza el motor y el estilo del selector de ubicación, pero es de sólo
 * lectura: un mapa arrastrable dentro de una fila expandible se movería por
 * accidente. Los mosaicos son claros en los dos temas: el estilo oscuro del
 * proveedor no deja leer las calles a este tamaño. Si el motor no puede iniciarse,
 * quedan las coordenadas en texto.
 */
export function LocationMapPreview({
  latitude,
  longitude,
  label,
  className,
}: LocationMapPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    setFailed(false);

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: STYLE_URL,
        center: [longitude, latitude],
        zoom: PREVIEW_ZOOM,
        interactive: false,
        attributionControl: { compact: true },
      });
    } catch {
      setFailed(true);
      return;
    }

    new Marker().setLngLat([longitude, latitude]).addTo(map);
    return () => map.remove();
  }, [latitude, longitude]);

  if (failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-lg border border-border bg-muted/40 p-3 text-center text-xs text-muted-foreground',
          className,
        )}
      >
        No se pudo cargar el mapa. Coordenadas: {latitude.toFixed(6)}, {longitude.toFixed(6)}.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={label ?? `Mapa con la ubicación ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`}
      className={cn('overflow-hidden rounded-lg border border-border bg-muted', className)}
    />
  );
}
