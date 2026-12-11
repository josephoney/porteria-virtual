## Why

En el despliegue de producción el mapa de ubicación de comunidades no cargaba. El
build no emitía el worker de MapLibre —la URL se arma en tiempo de ejecución a
partir de `import.meta.url` del bundle, con un template string que Vite no puede
analizar— así que el motor pedía `/assets/maplibre-gl-worker.mjs`, recibía 404 y
el mapa nunca llegaba a `load`. En desarrollo no se veía porque el archivo se
sirve junto al paquete. Las verificaciones visuales anteriores se hicieron sobre
el servidor de desarrollo, así que el hueco pasó inadvertido hasta el deploy.

## What Changes

- Nuevo módulo `apps/dashboard/src/lib/maplibre-worker.ts` que importa el worker
  con `?url` y lo registra con `setWorkerUrl` antes de construir el mapa.
- `ui/location-picker.tsx` y `ui/location-map-preview.tsx` lo importan por efecto
  secundario.
- El build emite `dist/assets/maplibre-gl-worker-<hash>.mjs` y el mapa carga en el
  sitio desplegado.
- `docs/design-system.md` documenta el patrón y que el mapa se verifica también
  sobre el build de producción y no sólo en desarrollo.
