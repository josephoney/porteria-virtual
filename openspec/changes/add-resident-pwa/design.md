# Design: PWA para residentes de Zima QR Access

## Contexto

`apps/zima-qr-access` es un solo proyecto Expo Router (SDK 58, React Native 0.88, React
19.3) donde el rol decide el modo: residente (`inicio`, `unidad`, `accesos`) y guardia
(`inicio`, `turno`, `accesos`, `comunicacion`), con las rutas del otro rol registradas
pero ocultas (`href: null`). La distribución es EAS. No hay destino web: faltan
`react-native-web` y `@expo/metro-runtime`, no hay `public/` ni `+html.tsx`.

## Decisiones

### Una app, dos artefactos (en vez de una app web aparte)

Se usa el destino web del mismo proyecto. La alternativa —un `apps/resident-web` con
Vite— aislaría el riesgo pero duplicaría toda la UI del residente (login, inicio, unidad,
accesos, crear pase, detalle de pase, tema, componentes, storage) y ambas versiones
empezarían a divergir el primer día.

Consecuencia que se acepta: un cambio en una pantalla compartida afecta a los dos
clientes y exige volver a probar el APK. Para que el riesgo sea mínimo en esta fase:

- Todo lo nuevo es web-only: `public/` (`index.html`, manifiesto, íconos), `app/app-movil.tsx` y el bloque `web` de `app.json`.
- El gate de rol usa `Platform.OS === 'web'` dentro de `app/(tabs)/_layout.tsx`, un
  archivo compartido, pero la condición es falsa en nativo.
- No se toca `Alert`, `Share` ni el selector de fechas; eso queda en Fase 3 y se hará con
  split por plataforma (`*.web.ts`), no con ramas dentro del archivo compartido.

### Modo residente únicamente en web

El guardia necesita cámara nativa y, en iOS, `BarcodeDetector`: `expo-camera` en web usa
esa API del navegador (`ExpoCamera.web.js` → `useWebBarcodeScanner`), que Safari no
implementa. Por eso el rol `guard` que abra la PWA se redirige a `app/app-movil.tsx`, una
pantalla que explica que el escaneo se hace en la app móvil y permite cerrar sesión. El
APK conserva el modo guardia sin cambios.

### Manifiesto propio en `public/` (en vez de generarlo)

Con Metro web (`output: single`) el manifiesto no se genera desde `app.json`; el archivo
se escribe a mano en `public/manifest.webmanifest`. El bloque `web` de `app.json` queda
para `bundler`, `output`, `favicon` y los metadatos que Expo sí consume.

Valores: `start_url` y `scope` en `/` (dominio propio en Fase 4), `display: standalone`,
`orientation: portrait` (coincide con `app.json`), `lang: es`, `theme_color` y
`background_color` `#0B1220`, `id: /`.

### Documento HTML en `public/index.html` (en vez de `app/+html.tsx`)

Verificado leyendo `@expo/cli` y el export real: `app/+html.tsx` **solo** se usa con
renderizado estático (`output: 'static'`). Con `output: 'single'` la plantilla base es
`public/index.html` si existe; si no, el CLI cae en su `static/template/index.html`.
Sobre esa plantilla el CLI sustituye `%LANG_ISO_CODE%` y `%WEB_TITLE%`, e inyecta
`theme-color` (desde `app.json`) más el favicon y los `<script>` del bundle. Por eso el
manifiesto y las metas de iOS viven en `public/index.html` y el `+html.tsx` se eliminó:
con `single` era código muerto que aparentaba funcionar.

Trampa registrada: la inyección reemplaza la **primera** aparición de `</body>`, así que
un comentario HTML dentro de la plantilla que contenga esa etiqueta se traga los scripts
y el build queda en blanco. El propio archivo lo advierte.

### Íconos derivados del artefacto existente

`assets/icon.png` es 1024×1024 y ya es la marca de la app. De ahí se generan
`icon-192.png`, `icon-512.png`, `apple-touch-icon-180.png` (fondo opaco) y
`maskable-512.png` (la marca al 80 % sobre fondo `#0B1220`, para que el recorte circular
de Android no corte el logo). No se agrega una librería de íconos ni un paso de build
extra: los PNG quedan versionados en `public/icons/`.

### Sin service worker todavía

La Fase 1 entrega instalación, no offline. Un service worker mal configurado en un
`output: single` sirve bundles viejos y es la causa más común de "la app no se actualiza".
Se deja para la Fase 2, donde se define: cache-first para `/_expo/static/**`, network-first
para navegación con fallback al `index.html` cacheado, y **network-only** para `/api/**`
(incluido `/api/bitacora/stream`, que es SSE) para no cachear datos de otro usuario en un
dispositivo compartido.

### Offline futuro

La Fase 2 deja el shell; el modo offline de datos es otro change (`add-offline-mode`,
Fase 3 del roadmap). Para no rehacerlo, toda persistencia local ya pasa por
`src/auth/storage.ts` (SecureStore en nativo, `localStorage` en web): una cola de
escrituras con `requestId` encajaría ahí, reusando la idempotencia por
`(device_id, request_id)` que ya existe en el servidor.

### Módulos partidos por plataforma para la paridad del residente

Tres piezas de la app no existen en `react-native-web` y se resolvieron con archivos de
sufijo `.web.tsx` en vez de ramas `Platform.OS === 'web'` dentro del mismo componente:

- **Diálogos** (`src/lib/confirm.ts` + `confirm.web.ts`, forma en `confirm.types.ts`).
  `Alert` de react-native-web es `class Alert { static alert() {} }`: cualquier
  confirmación se perdía en silencio, incluido "Cerrar sesión". La versión web usa
  `window.confirm`/`window.alert`. Límite aceptado: el diálogo del navegador no permite
  cambiar el texto de los botones, así que título y mensaje deben explicar la acción por
  sí solos.
- **Fecha y hora** (`src/components/date-time-field.tsx` + `.web.tsx`). El picker
  comunitario no tiene implementación web y el campo no abría nada. La versión web usa
  `input[type=date]`/`input[type=time]`, que además abren el selector del sistema en el
  teléfono y respetan `min`/`max`. El contrato compartido vive en `.types.ts` porque `tsc`
  resuelve el archivo nativo y Metro el web: sin él, las props se desincronizan sin que
  nadie lo note. Un `<input>` no hereda la tipografía de la app (react-native-web le pone
  `font: 14px System` al `Text` y el `body` deja lo que traiga el navegador, serif en
  Chrome), así que el control declara explícitamente la misma pila sans-serif y
  `colorScheme: 'dark'` para los iconos del selector.
- **Compartir** (`src/lib/share.ts` + `.web.ts`, forma en `share.types.ts`). `Share` de
  react-native-web lanza "Share is not supported in this browser" al invocarse. La versión
  web intenta `navigator.share` (solo existe en contexto seguro y en navegadores móviles
  recientes) y, si no está o el usuario cancela, copia el texto con `expo-clipboard` y cae
  a `document.execCommand('copy')` cuando la Clipboard API exige HTTPS. En los dos caminos
  avisa por `notify`, así que el botón nunca se queda mudo. Se descartó abrir
  `https://wa.me/?text=` en una pestaña nueva: decide por el usuario el canal y en web
  pierde el contexto de la app.
- **Teclado del login** (`src/lib/use-visual-viewport.ts`). `KeyboardAvoidingView` no
  reacciona en web y el teclado del teléfono sólo achica `window.visualViewport`, no el
  documento: con el alto viejo el campo de contraseña quedaba debajo del teclado. La
  pantalla toma el alto visible real y centra con márgenes automáticos (no con
  `justifyContent: 'center'`, que recorta lo de arriba cuando el contenido no entra).

Aparte, la hoja de cuenta de `AppHeader` envolvía los botones en un `Pressable` con rol de
botón. En web eso produce un `<button>` dentro de otro: React reporta el nesting inválido
y el toque en "Cerrar sesión" no llegaba a nada. El fondo ahora es un `View` con un
`Pressable` hermano de la hoja, el mismo patrón de `help-hint.tsx`.

### Subdominio propio para la PWA (en vez de una ruta del dashboard)

La app se sirve en `RESIDENT_APP_HOST` (p. ej. `residente.<dominio>`), en la raíz de ese
host. Bajo una ruta como `/app/` habría que recompilar con `experiments.baseUrl`,
reescribir el manifiesto y convivir con el `scope` del service worker de la Fase 2,
porque el export referencia `/_expo/static/**` de forma absoluta y el manifiesto declara
`start_url` y `scope` en `/`. El subdominio cuesta un registro DNS y no toca el build.

El API se proxya en ese mismo host (`handle /api/*` en Caddy), así el teléfono nunca hace
una petición cruzada y no hay preflight que depender de `CORS_ORIGINS`; el origen del
subdominio se declara igual en la lista porque los POST salen con cabecera `Origin`.

Dos variables quedan horneadas en el build y obligan a reconstruir la imagen si cambian:
`EXPO_PUBLIC_API_URL` (la lee `src/config.ts`) y `VITE_RESIDENT_APP_URL` (el enlace del
login del dashboard). La segunda es opcional: sin valor el enlace no se dibuja, así que
un despliegue sin PWA no expone una URL muerta.

### Aviso de instalación dentro de la app (en vez de confiar en el navegador)

Ningún navegador instala la PWA solo: la opción vive en un menú que cambia por plataforma
y, en la prueba real del despliegue, nadie la encontró. La app se ofrece a sí
misma desde `src/components/install-card.tsx`, sobre `src/lib/install.web.ts`:

- Con `beforeinstallprompt` (Chromium de escritorio y Android) el evento se captura con
  `preventDefault()` y se reofrece desde un botón "Instalar". El evento es de un solo uso:
  se descarta después de `userChoice`.
- Sin el evento (iOS, o Android que no lo expone) el botón se reemplaza por la instrucción
  del sistema: "Compartir → Añadir a pantalla de inicio" en iOS, "menú → Instalar
  aplicación" en Android. En escritorio sin el evento no se muestra nada: la barra de
  direcciones ya lo ofrece y el aviso solo sería ruido.
- Con `display-mode: standalone` (ya instalada) el aviso no existe. "Ahora no" se guarda en
  `localStorage`, no en el servidor: es una preferencia del dispositivo.
- El botón "Instalar" es secundario; la acción principal de esa pantalla sigue siendo
  "Ingresar". Descartar, en cambio, no es una acción sino la salida: es un enlace chico y
  subrayado, con el estilo de texto de `ui.link`, para que la instrucción de instalación
  quede como único foco de la tarjeta.
- El evento capturado vive en un store de módulo, no en el estado del hook. Se dispara una
  sola vez por carga de página y el login se desmonta al entrar, así que una instancia
  creada después (la portada del residente) nunca lo recibía: el aviso aparecía una vez y
  desaparecía. Los listeners se registran al importar el módulo, para no perder un evento
  que llegue antes de que React monte, y `appinstalled` marca el store como instalado para
  que el aviso no reaparezca como instrucción manual.

## Riesgos

| Riesgo                                                                                | Mitigación                                                                                                                                 |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `react-native-web` altera el bundle nativo                                            | Metro resuelve por plataforma; se valida con `expo export -p web` y con `typecheck`; sin cambios en archivos compartidos más allá del gate |
| Ruta de guardia accesible por URL directa en web (`/turno`, `/accesos`)               | El layout de pestañas redirige antes de montar; el escáner no se abre sin turno                                                            |
| Selector de fechas en la PWA no abre (Fase 3)                                         | Resuelto: `date-time-field.web.tsx` con `input[type=date]`/`input[type=time]`, verificado sobre el export                                  |
| Compartir depende de `navigator.share`, que no existe en escritorio ni sin HTTPS      | Respaldo en portapapeles con aviso al usuario; la hoja nativa queda por probar en teléfono                                                 |
| `beforeinstallprompt` no dispara (navegador sin soporte, o el usuario ya la descartó) | Instrucción manual por plataforma; en escritorio sin el evento el aviso se omite en vez de mostrar un botón muerto                         |
| Compose falla si falta `RESIDENT_APP_HOST`                                            | `:?falta RESIDENT_APP_HOST` detiene el despliegue antes de que Caddy intente el certificado                                                |
| CORS bloquea la PWA en desarrollo                                                     | `CORS_ORIGINS` con `http://localhost:8081` y el origen LAN de Metro                                                                        |
| Íconos borrosos o recortados                                                          | Se generan desde el PNG de 1024 y el maskable usa zona segura del 80 %                                                                     |

## Verificación

1. `pnpm --filter @porteria/zima-qr-access typecheck` sin errores.
2. `pnpm exec prettier --check` sobre los archivos tocados.
3. `expo export -p web` en `apps/zima-qr-access`: `dist/index.html` enlaza
   `/manifest.webmanifest`, y `dist/` contiene `manifest.webmanifest`, `icons/*` y los
   metadatos de iOS.
4. `openspec validate add-resident-pwa --strict`.
5. Hecho: el export servido en estático se cargó en navegador — renderiza el login del
   residente, 0 errores de consola, `body` en `rgb(11, 18, 32)`, manifiesto 200 y
   `serviceWorker.getRegistrations()` en 0 (coherente con la Fase 1 sin service worker).
6. Hecho: la paridad del residente se probó sobre el export servido en estático — el
   campo "Desde" es un `input[type=date]` editable, la hoja de cuenta no emite el error de
   botón anidado y "Cerrar sesión" confirma, vuelve al login y borra `zima.session`.
7. Hecho: instalación desde el propio export — con UA de iPhone el login muestra "Compartir →
   Añadir a pantalla de inicio", un `beforeinstallprompt` sintético muestra el botón
   "Instalar", "Ahora no" (enlace subrayado, 36 px de alto) la oculta y la decisión
   sobrevive a la recarga, sin desborde a 390 px.
8. Manual pendiente: instalar desde Chrome Android y verificar que el rol guardia no abre
   pestañas; en iOS, "Añadir a pantalla de inicio".
