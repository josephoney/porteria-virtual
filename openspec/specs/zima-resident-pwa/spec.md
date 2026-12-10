# zima-resident-pwa Specification

## Purpose

Web build of the resident app, installable from the browser and served on its own origin:
manifest, in-app installation notice, resident flow parity on the web, and the API origin
that allows it. The native build keeps the guard experience; offline shell lives in the
pending `add-resident-pwa-offline` change.

## Requirements

### Requirement: Installable web build served as a manifest

The web build SHALL declare a PWA manifest so the resident app can be installed from the
browser without going through the APK.

El manifiesto vive en `public/manifest.webmanifest` y se enlaza desde `public/index.html`
(la plantilla real con `output: 'single'`), con el mismo nombre, tema y orientación que la
app nativa.

#### Scenario: Manifest is served and linked

- **WHEN** the web build is served from its root
- **THEN** `GET /manifest.webmanifest` returns the manifest as JSON
- **AND** `index.html` links it with `<link rel="manifest" href="/manifest.webmanifest">`

#### Scenario: Manifest describes a standalone app

- **WHEN** the manifest is read
- **THEN** it declares `name`, `short_name`, `lang: "es"`, `id`, `start_url` and `scope`
  equal to `/`
- **AND** it declares `display: "standalone"`, `orientation: "portrait"`,
  `theme_color` and `background_color` equal to `#0B1220`
- **AND** it declares `description`

#### Scenario: Manifest carries the required icon set

- **WHEN** the manifest icons are inspected
- **THEN** it lists a 192×192 PNG, a 512×512 PNG and a 512×512 PNG with
  `purpose: "maskable"`
- **AND** every icon URL resolves to an existing file in the build
- **AND** the maskable icon keeps the brand inside the safe area over the `#0B1220`
  background

#### Scenario: iOS installation metadata

- **WHEN** the page is opened in mobile Safari
- **THEN** `index.html` declares `apple-touch-icon`, `apple-mobile-web-app-capable`,
  `apple-mobile-web-app-status-bar-style` and `apple-mobile-web-app-title`
- **AND** the document background is `#0B1220` so the standalone window has no white flash

### Requirement: The app offers its own installation

The web build SHALL invite the resident to install it while it runs in a browser tab, and
SHALL show the platform instructions when the browser has no install dialog.

Ningún navegador instala una PWA por su cuenta: la opción queda en un menú distinto en
cada plataforma, así que la app muestra una tarjeta "Instala la app" construida sobre
`src/lib/install.web.ts`.

#### Scenario: Install button when the browser offers a prompt

- **WHEN** the page runs in a browser tab and the browser fires `beforeinstallprompt`
- **THEN** the login and the resident home show a card titled "Instala la app"
- **AND** its button "Instalar" opens the browser install dialog from the captured event
- **AND** the button is secondary so "Ingresar" stays the primary action of that screen

#### Scenario: Manual instructions without an install prompt

- **WHEN** the browser does not fire `beforeinstallprompt`
- **THEN** iOS reads "Toca Compartir y elige «Añadir a pantalla de inicio»."
- **AND** Android reads "En el menú del navegador elige «Instalar aplicación»."
- **AND** desktop shows no card, because the address bar already offers the install

#### Scenario: The notice does not come back

- **WHEN** the resident chooses "Ahora no"
- **THEN** the card disappears and the choice is remembered in `localStorage`
- **AND** with `display-mode: standalone` the card is never rendered

#### Scenario: The notice is web-only

- **WHEN** the app runs in the native build
- **THEN** `src/lib/install.ts` returns an invisible state and no install UI is rendered

### Requirement: Web build limited to the resident mode

The web build SHALL expose only the resident experience; the guard flow remains in the
native app.

`expo-camera` en web depende de `BarcodeDetector`, que Safari no implementa, así que el
escaneo no es confiable en un navegador. Por eso en web el rol `guard` no entra a las
pestañas.

#### Scenario: Guard is redirected on web

- **WHEN** a user whose active membership role is `guard` navigates to the web build
- **THEN** the tab layout redirects to the informational screen instead of rendering the
  guard tabs
- **AND** that screen explains that scanning happens in the mobile app
- **AND** it offers signing out

#### Scenario: Resident keeps the normal tabs on web

- **WHEN** a user whose active membership role is `owner`, `tenant` or `resident`
  navigates to the web build
- **THEN** the resident tabs (`Inicio`, `Mi unidad`, `Accesos`) render as in the native app

#### Scenario: Guard routes do not open by direct URL

- **WHEN** someone opens a guard-only route such as `/turno` or `/comunicacion` in the
  web build
- **THEN** the redirect to the informational screen happens before the guard screen mounts
- **AND** the scanner is never displayed in the browser

### Requirement: Native build keeps the guard experience

The web target SHALL NOT change the native bundle.

`public/` y el bloque `web` de `app.json` solo existen para el build web; Metro no los
incluye en el APK.

#### Scenario: Guard tabs remain in the native app

- **WHEN** the app is built for Android or iOS
- **THEN** the guard tabs (`Inicio`, `Turno`, `Accesos`, `Comunicación`) still render
- **AND** the QR scanner still opens from the camera

#### Scenario: Web-only assets are absent from the native bundle

- **WHEN** the native bundle is created
- **THEN** `manifest.webmanifest`, `public/icons/*` and `public/index.html` are not part of it

### Requirement: Resident flows complete in the browser

The web build SHALL finish the resident actions that natively rely on system dialogs or
platform pickers, instead of silently doing nothing.

`react-native-web` deja `Alert`, `Share` y el selector de fechas comunitario sin
implementación: en el navegador la confirmación nunca llegaba, compartir lanzaba "Share is
not supported in this browser" y la fecha se quedaba en el valor por defecto. Por eso los
diálogos usan `window.confirm`/`window.alert` (`src/lib/confirm.web.ts`), compartir usa la
Web Share API con respaldo en el portapapeles (`src/lib/share.web.ts`) y el campo de fecha
y hora usa los controles del navegador (`src/components/date-time-field.web.tsx`).

#### Scenario: Signing out really signs out

- **WHEN** the resident opens the account sheet and chooses "Cerrar sesión"
- **THEN** a confirmation dialog appears before anything happens
- **AND** accepting clears the stored session and returns to the login screen
- **AND** the sheet does not nest a button inside another button

#### Scenario: Every destructive action asks first

- **WHEN** the resident revokes or regenerates a pass, or a guard closes the shift
- **THEN** a confirmation dialog asks for the action and the verb is part of the message
- **AND** cancelling leaves the data unchanged

#### Scenario: Dates and times can be chosen

- **WHEN** the resident picks "Varios días", a recurrence end or a schedule
- **THEN** the field renders an editable date or time control with the current value
- **AND** the change updates the pass summary
- **AND** the control refuses days before the minimum date
- **AND** the control draws its text with the same sans-serif stack as the rest of the app,
  not with the browser default for form controls

#### Scenario: Sharing a pass does not fail on the web

- **WHEN** the resident taps "Compartir" on a pass in the browser
- **THEN** the action never ends in a "share is not supported" error
- **AND** if the browser implements the Web Share API, the system share sheet opens with
  the pass message
- **AND** otherwise the message is copied to the clipboard and the user is told so
- **AND** the same button keeps opening the native share sheet in the mobile app

#### Scenario: Login stays usable with the on-screen keyboard

- **WHEN** the resident types the email on a phone and the keyboard covers the lower half
- **THEN** the password field and the submit button remain reachable without scrolling by
  hand
- **AND** the form never clips content above the visible area when it does not fit

### Requirement: Resident app served from its own origin

The resident web build SHALL be served from the root of a dedicated host and talk to the
API through that same origin, so installing it never depends on a subpath.

El export referencia `/_expo/static/**` de forma absoluta y el manifiesto declara
`start_url` y `scope` en `/`. Servirla bajo una ruta obligaría a recompilar con
`experiments.baseUrl` y a reescribir el manifiesto.

#### Scenario: The build is published on the resident host

- **WHEN** the `web` image is built and deployed
- **THEN** `deploy/web.Dockerfile` exports the Expo web build and copies it to
  `/srv/movil`
- **AND** Caddy serves that directory at the root of `RESIDENT_APP_HOST` with
  `try_files {path} /index.html`
- **AND** `EXPO_PUBLIC_API_URL` was set to `https://RESIDENT_APP_HOST` at build time

#### Scenario: The API answers on the resident host

- **WHEN** the app requests `/api/**` from `RESIDENT_APP_HOST`
- **THEN** Caddy proxies it to the API without buffering the SSE streams
- **AND** that origin is listed in `CORS_ORIGINS`

#### Scenario: Residents find the app from the dashboard

- **WHEN** someone opens the dashboard login, registration or password recovery screen
- **THEN** a link invites residents to open the app on their phone
- **AND** that link points to `VITE_RESIDENT_APP_URL`
- **AND** if the variable is empty the link is not rendered

### Requirement: Web development origin allowed by the API

The API SHALL accept the Metro web origin so the PWA can be exercised in development.

Sin esto la PWA carga pero todas las llamadas al API fallan por CORS, incluido el login.

#### Scenario: Login works from the web build in development

- **WHEN** the web build runs on `http://localhost:8081`
- **THEN** `CORS_ORIGINS` includes that origin
- **AND** the login request completes with a session token
