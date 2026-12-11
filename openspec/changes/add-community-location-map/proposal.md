# Propuesta: ubicar la comunidad en un mapa

## Por qué

Las coordenadas de la comunidad se escriben hoy como dos números decimales en el
diálogo de alta y edición. Nadie se sabe de memoria la latitud de su conjunto, el
campo se deja vacío o se copia mal, y desde `add-home-day-weather-widget` esas
coordenadas alimentan el clima del Inicio en la app: un error de tipeo deja la
tarjeta sin clima sin que nadie sepa por qué.

El administrador piensa en lugares, no en decimales. Elegir el punto en un mapa y
leer las coordenadas que resultan es más rápido, más confiable y deja el dato
listo para el clima.

## Qué cambia

- El diálogo de crear/editar comunidad gana una sección **Ubicación** con un mapa:
  buscar por nombre o dirección, tocar el mapa o arrastrar el marcador para fijar
  el punto.
- El punto elegido escribe `latitude`/`longitude` con seis decimales en el mismo
  formulario; los inputs numéricos siguen existiendo, editables y sincronizados con
  el mapa.
- Se puede quitar la ubicación; la comunidad vuelve a quedar sin coordenadas y la
  app muestra sólo día y hora.
- La ayuda del campo explica que la ubicación habilita el clima del Inicio.
- Sin conexión, o si el mapa no carga, el formulario sigue funcionando: los inputs
  numéricos son el camino alternativo y el guardado no depende del mapa.

## Fuera de alcance

- Límites o polígonos de la comunidad, geocercas y validación de que el punto cae
  dentro de un área.
- Rellenar la dirección desde el mapa: la búsqueda sólo centra el mapa, no escribe
  `address`.
- Mostrar el mapa en el panel de detalle de la comunidad; el mapa vive en el
  formulario.
- Cambios de API, base de datos o permisos: `latitude`/`longitude` ya existen y la
  validación `-90..90` / `-180..180` se mantiene como está.

## Capacidades

- **Modificada**: `community-profile` (requerimiento _Community profile fields_).

## Impacto

- `apps/dashboard/src/components/admin/AdminPanel.tsx` (sección Ubicación del diálogo)
- `apps/dashboard/src/components/ui/location-picker.tsx` (nuevo)
- `apps/dashboard/package.json` (`maplibre-gl`, carga diferida)
- `docs/design-system.md` (patrón de mapa dentro de un formulario)
- `openspec/specs/community-profile/spec.md` (delta)
