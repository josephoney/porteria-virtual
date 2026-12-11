# Tareas: el worker del mapa llega al build de producción

## 1. Worker en el build

- [x] 1.1 Crear `apps/dashboard/src/lib/maplibre-worker.ts` con
      `import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'` y
      `setWorkerUrl(workerUrl)`.
- [x] 1.2 Importarlo por efecto secundario desde `ui/location-picker.tsx` y
      `ui/location-map-preview.tsx`.
- [x] 1.3 Verificar que `dist/assets` incluye `maplibre-gl-worker-<hash>.mjs`
      (524 kB) y que se sirve con código 200.

## 2. Verificación y cierre

- [x] 2.1 Pasar `tsc -b`, `build`, `check:theme` y `eslint`.
- [x] 2.2 Probar el mapa sobre `vite preview` (build de producción) con una sesión
      de administrador de comunidad: canvas presente, calles dibujadas, sin aviso
      de error y sin 404 del worker.
- [x] 2.3 Comprobar que en desarrollo el worker sigue sirviéndose desde el paquete.
- [x] 2.4 Documentar el patrón en `docs/design-system.md`.
- [x] 2.5 `openspec validate fix-map-worker-production-build --strict`.
