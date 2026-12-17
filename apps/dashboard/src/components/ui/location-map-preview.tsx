import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker, NavigationControl } from 'maplibre-gl';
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
  /** Texto accesible del contenedor del mapa. */
  label?: string;
  className?: string;
};

/**
 * Vista previa de la ubicación guardada de una comunidad.
 *
 * Reutiliza el motor y el estilo del selector de ubicación, pero sin edición:
 * se puede arrastrar y acercar. `cooperativeGestures` evita secuestrar la
 * página: la rueda zooma solo con ctrl/meta y en táctil se arrastra con dos
 * dedos. Los mosaicos son claros en los dos temas: el estilo oscuro del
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
        cooperativeGestures: true,
        dragRotate: false,
        attributionControl: { compact: true },
      });
      // Sin brújula: `dragRotate` está apagado, no debe ofrecer un control que
      // no hace nada.
      map.addControl(
        new NavigationControl({ showCompass: false, visualizePitch: false }),
        'top-right',
      );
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
      aria-label={
        label ?? `Mapa navegable con la ubicación ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
      }
      className={cn('overflow-hidden rounded-lg border border-border bg-muted', className)}
    />
  );
}
