# Diseño: mapa para ubicar la comunidad

## 1. Elección del servicio de mapas

| Opción                             | Costo / clave                                       | Peso                         | Encaje                                                                                             | Riesgo                                                                              |
| ---------------------------------- | --------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **MapLibre GL JS + OpenFreeMap**   | Sin clave ni facturación                            | ~230 KB gzip, carga diferida | Vectorial, estilos neutros (estilo `positron` equivalente a Linear/Stripe), rotación y zoom suaves | Depende de un servicio comunitario sin SLA                                          |
| MapTiler SDK / MapLibre + MapTiler | Clave gratuita con cuota, plan pago para producción | Igual                        | Lo mismo, con SLA, estilos y geocodificación propia                                                | Alta de cuenta, clave en el bundle del navegador y un proveedor más que administrar |
| Leaflet + tiles ráster de OSM      | Sin clave                                           | ~45 KB gzip                  | Simple y probado, pero ráster: se ve pixelado al acercar y el estilo no es corporativo             | Política de uso de tiles de OSM desaconseja producción intensiva                    |
| Google Maps JS                     | Facturación obligatoria                             | ~350 KB                      | Excelente cobertura y geocodificación                                                              | Costo por carga, cookies de terceros, licencia incompatible con la estética buscada |

**Decisión: MapLibre GL JS con el estilo vectorial de OpenFreeMap.**

- No hay clave que rotar ni costo por vista, y el administrador abre este mapa
  pocas veces al mes: el volumen real es mínimo.
- El estilo base (`https://tiles.openfreemap.org/styles/positron`) es claro, gris
  azulado y sin saturación, coherente con la paleta Corporate Premium.
- Si el proyecto crece y se quiere SLA o geocodificación incluida, se cambia sólo
  la URL del estilo por MapTiler: el componente y el resto del formulario no
  cambian.
- La atribución (`© OpenStreetMap`, OpenFreeMap) queda visible en la esquina del
  mapa, como exigen las licencias.

## 2. Búsqueda de lugares

La búsqueda usa **Nominatim** (OpenStreetMap) desde el navegador, sin clave:

- Se dispara con 3 caracteres o más, con debounce de 600 ms y una sola petición en
  vuelo; `accept-language=es`.
- Devuelve hasta 5 resultados con nombre y localidad; elegir uno centra el mapa y
  fija el marcador en esas coordenadas.
- Es un extra: si falla o no hay red, el mapa y los inputs siguen funcionando.
- Uso responsable: debounce, sin autocompletar por tecla sin pausa y sin llamadas
  desde el servidor. Si el volumen creciera, se reemplaza por el geocoder del
  proveedor de tiles.

## 3. Comportamiento del componente

`LocationPicker` (`apps/dashboard/src/components/ui/location-picker.tsx`):

```ts
type LocationPickerProps = {
  latitude: string; // valor del formulario, sin convertir
  longitude: string;
  onChange: (next: { latitude: string; longitude: string } | null) => void;
  disabled?: boolean;
};
```

- Sin coordenadas: el mapa arranca centrado en una vista general del país y sin
  marcador; el primer clic crea el marcador.
- Con coordenadas: el mapa centra en el punto y muestra el marcador.
- Clic en el mapa y arrastre del marcador llaman a `onChange` con seis decimales
  (`toFixed(6)`), que es la precisión de la columna `numeric(9,6)`.
- Si el usuario edita los inputs numéricos, el mapa recentra y mueve el marcador
  (efecto sobre los props); no se reescribe el valor mientras se escribe.
- Botón «Quitar ubicación» llama a `onChange(null)` y limpia ambos campos.
- El mapa es sólo una ayuda visual: el camino accesible son los inputs numéricos y
  la búsqueda, que sí reciben teclado y lector de pantalla. Las coordenadas
  elegidas se anuncian en una región `aria-live="polite"`.

## 4. Integración en el diálogo

- Sección **Ubicación** entre dirección y logo, con el mapa a 260 px de alto
  (200 px en pantallas angostas) y borde `border-border`.
- Los dos inputs existentes pasan a una fila bajo el mapa, con la etiqueta
  «Latitud»/«Longitud» y el mismo `id` (`admin-community-latitude`,
  `admin-community-longitude`) para no romper los tests de formulario.
- La validación del servidor no cambia: fuera de rango sigue siendo 400. En el
  cliente se mantiene el mensaje actual.
- `maplibre-gl` se importa con `import('maplibre-gl')` dentro de un efecto y su
  CSS con `import('maplibre-gl/dist/maplibre-gl.css')`, para que el chunk del mapa
  no pese en la carga inicial del panel.

## 5. Riesgos y mitigaciones

- **El proveedor de tiles no responde**: el mapa queda gris con el mensaje «No se
  pudo cargar el mapa» y los inputs siguen editables. Nunca bloquea el guardado.
- **Nominatim limita o corta**: la búsqueda muestra un aviso discreto y el usuario
  fija el punto a mano.
- **Sin red**: igual que el caso anterior; el formulario no depende del mapa.
- **CSP**: hoy el dashboard no define `Content-Security-Policy`; si se agrega, debe
  permitir `tiles.openfreemap.org` en `connect-src`/`img-src` y
  `nominatim.openstreetmap.org` en `connect-src`.

## 6. Verificación

- `pnpm --filter @porteria/dashboard exec tsc -b` y `pnpm --filter @porteria/dashboard build`.
- Checklist manual: alta con mapa, edición de una comunidad con coordenadas,
  edición de una sin coordenadas, quitar ubicación, input manual que mueve el
  marcador, guardado y clima visible en la app.
- Sin pruebas automatizadas nuevas: el componente depende de WebGL y de un
  proveedor externo; la lógica de negocio no cambia.
