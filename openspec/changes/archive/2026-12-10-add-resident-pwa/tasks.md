# Tasks: PWA para residentes de Zima QR Access

## 1. Destino web (Fase 0)

- [x] 1.1 Instalar `react-native-web` y `@expo/metro-runtime` con `expo install`. Quedó
      `react-native-web@^0.21.4` y `@expo/metro-runtime@~58.0.19`; `bundledNativeModules.json`
      declara `~0.21.4` y `~58.0.17`, así que `expo install` resolvió un parche por encima.
      Aviso conocido: `@expo/metro-runtime` pide `@expo/log-box@^58.0.16` y el árbol trae
      58.0.15 (afecta al overlay de errores en dev, no al export verificado).
- [x] 1.2 Declarar `web` en `app.json`: `bundler: metro`, `output: single`, `favicon`,
      `name`, `shortName`, `lang`, `themeColor`, `backgroundColor`, `display`,
      `orientation` y `startUrl`.
- [x] 1.3 Agregar el origen de Metro web a `CORS_ORIGINS` en `.env` y `.env.example`
      (`http://localhost:8081` y el origen LAN equivalente).
- [x] 1.4 Agregar el script `web:export` (`expo export -p web`) a `package.json`.

## 2. Instalable (Fase 1)

- [x] 2.1 Crear `public/manifest.webmanifest` con `id`, `name`, `short_name`,
      `description`, `lang: es`, `start_url` y `scope` en `/`, `display: standalone`,
      `orientation: portrait`, tema y fondo `#0B1220`, e íconos 192/512/maskable.
- [x] 2.2 Generar `public/icons/icon-192.png`, `icon-512.png`,
      `apple-touch-icon-180.png` y `maskable-512.png` desde `assets/icon.png` (1024×1024),
      con la marca al 80 % sobre fondo `#0B1220` en el maskable.
- [x] 2.3 Crear `public/index.html` con `manifest`, `theme-color` vía `app.json`,
      `description`, `viewport-fit=cover`, `apple-touch-icon`,
      `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`,
      `apple-mobile-web-app-title` y fondo `#0B1220` en `html` y `body`.
      Corrección: el plan decía `app/+html.tsx`, pero con `output: 'single'` ese archivo
      no se usa (solo aplica a `output: 'static'`); la plantilla real es `public/index.html`.
- [x] 2.4 Crear `app/app-movil.tsx`: pantalla que explica que el escaneo se hace en la
      app móvil, con cierre de sesión.
- [x] 2.5 En `app/(tabs)/_layout.tsx`, redirigir a `/app-movil` cuando
      `Platform.OS === 'web'` y el modo sea `guard`.

## 3. Verificación

- [x] 3.1 `pnpm --filter @porteria/zima-qr-access typecheck` sin errores.
- [x] 3.2 `pnpm exec prettier --check` limpio en los archivos tocados.
- [x] 3.3 `expo export -p web` genera `dist/` con `manifest.webmanifest`, `icons/` y el
      `index.html` enlazando el manifiesto.
- [x] 3.4 `openspec validate add-resident-pwa --strict`.
- [x] 3.5 Servir `dist/` en estático y abrirlo en navegador: renderiza el login del
      residente sin errores de consola, `body` en `rgb(11, 18, 32)`, manifiesto 200 y
      cero service workers registrados.
- [x] 3.6 Probado desde un teléfono en la misma red con `expo start --web`
      (`http://192.168.0.9:8081`) y `EXPO_PUBLIC_API_URL=http://192.168.0.9:3000`: el
      login del residente entra. CORS verificado contra el origen exacto del teléfono
      (preflight `OPTIONS /api/auth/login` → 204 y `POST` → 200 con
      `access-control-allow-origin: http://192.168.0.9:8081`).
- [x] 3.7 Sobre el export servido en estático (`localhost:5176`, residente "María
      Residente"): el campo "Desde" es un `input[type=date]` enfocable y editable
      (cambió a 30/12/2026 y el resumen se actualizó), los dos `input[type=time]` existen
      con `08:00`/`18:00`, la hoja de cuenta ya no emite el error de botón anidado
      (`button button` = 0) y "Cerrar sesión" acepta el `window.confirm`, vuelve al login
      y borra `zima.session`. A 390×600 el login muestra los dos campos y el botón sin
      desplazarse.

## 4. Shell offline (Fase 2, movido)

El service worker y el modo sin conexión salieron a `add-resident-pwa-offline` el
2026-12-10: no tienen requisito en el delta de este change y no bloquean la Fase 1, que ya
está desplegada. Se archivaron ahí para que el trabajo no se pierda con la carpeta.

## 5. Paridad web del residente (Fase 3)

- [x] 5.1 Confirmaciones: `Alert.alert` es un método vacío en react-native-web, así que
      "Cerrar sesión", revocar y regenerar un pase no hacían nada en el navegador.
      `src/lib/confirm.ts` quedó como implementación nativa y se agregó
      `src/lib/confirm.web.ts` con `window.confirm`/`window.alert`; la forma compartida
      vive en `src/lib/confirm.types.ts`. `app/pass/[id].tsx` pasó de cinco `Alert.alert`
      a `confirmAction`/`confirmDestructive`/`notify`. Límite: el diálogo del navegador
      no cambia el texto de los botones, así que título y mensaje tienen que explicar la
      acción sin depender del verbo del botón.
- [x] 5.2 Compartir pase: `Share` de react-native-web lanza _"Share is not supported
      in this browser"_ en cuanto se toca el botón. Se partió por plataforma:
      `src/lib/share.ts` (nativo, `Share.share`), `src/lib/share.web.ts` y la forma en
      `src/lib/share.types.ts`. La versión web intenta `navigator.share` y, si no existe o
      el usuario cancela, copia el texto con `expo-clipboard` y cae a
      `document.execCommand('copy')` si el navegador exige contexto seguro; en los dos
      caminos avisa con `notify` que el link quedó copiado. Verificado sobre el export:
      un solo aviso "Link copiado…". La rama de `navigator.share` (hoja nativa de
      compartir) no se pudo ejercitar en el navegador de escritorio porque ahí no existe;
      queda por probar en teléfono con HTTPS.
- [x] 5.3 Fechas: `@react-native-community/datetimepicker` no renderiza nada en web. El
      campo salió de `app/create.tsx` a `src/components/date-time-field.tsx` (nativo) con
      respaldo `date-time-field.web.tsx` sobre `input[type=date]`/`input[type=time]`, y el
      contrato común en `date-time-field.types.ts` (tsc resuelve el nativo, Metro el web).
- [x] 5.4 `src/lib/camera-prefs.ts` usa `SecureStore` sin guardia web; reusar el adapter
      de `src/auth/storage.ts`. Hecho: `readRaw`/`writeRaw` eligen `localStorage` en
      `Platform.OS === 'web'` y `SecureStore` en nativo; sin globals de navegador, la
      preferencia queda en la caché en memoria de la sesión. Corrección del registro: no
      era un defecto visible del residente — `camera-prefs` solo lo importa
      `EvidenceCapture`, que solo monta `guard-scan.tsx`, y el guardia está redirigido a
      `/app-movil` en web. Corrige el camino que se rompería el día que exista la PWA de
      guardia; en el APK nada cambia. Esa PWA, y el delta `MODIFIED` de "Web build limited
      to the resident mode", van en su propio change.
- [x] 5.5 Botón anidado en la hoja de cuenta: `AppHeader` envolvía la hoja en un
      `Pressable` con rol de botón, y en web eso produce `button > div > button`. El
      error de nesting bloqueaba el cierre de sesión. Ahora el fondo es un `View` con un
      `Pressable` hermano de la hoja (`StyleSheet.absoluteFill`), como en `help-hint`.
- [x] 5.6 Teclado en el login: el teclado del teléfono tapaba "Contraseña". Se agregó
      `src/lib/use-visual-viewport.ts` (`window.visualViewport`) y `app/index.tsx` fija el
      alto de la pantalla a lo que de verdad se ve, con centrado por márgenes automáticos
      para que el contenido siga siendo alcanzable cuando no entra entero.
- [x] 5.7 Tipografía de los campos de fecha: el `input` del navegador no hereda la
      tipografía de la app (`Text` de react-native-web usa `font: 14px System` y el body
      deja la fuente por defecto, que en Chrome es serif). `date-time-field.web.tsx`
      declara la misma pila sans-serif que react-native-web
      (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif`) y
      `colorScheme: 'dark'` para los iconos del selector. Confirmado en el navegador: el
      control ya computa la pila sans-serif.

## 6. Despliegue (Fase 4)

- [x] 6.1 Publicar `dist/` en un subdominio propio con `try_files {path} /index.html`.
      `deploy/web.Dockerfile` ahora copia `apps/zima-qr-access/package.json` antes de
      `pnpm install` y corre `web:export` junto a los otros tres builds; el runtime copia
      `dist/` a `/srv/movil`. `deploy/Caddyfile` ganó un bloque de sitio para
      `{$RESIDENT_APP_HOST}` que sirve esa carpeta en la raíz y proxya `/api/*` y
      `/health` al API, así el bundle trabaja contra su mismo origen. Los chunks
      `/_expo/static/*` se cachean como inmutables.
- [x] 6.2 Origen en `CORS_ORIGINS` y documentación. `docker-compose.staging.yml` y
      `deploy/docker-compose.prod.yml` declaran `https://${RESIDENT_APP_HOST}` en
      `CORS_ORIGINS` (los POST llegan con cabecera `Origin` aunque el proxy los haga
      parecer mismo origen), pasan `RESIDENT_APP_HOST` al contenedor `web` y lo hornean
      como `EXPO_PUBLIC_API_URL` y `VITE_RESIDENT_APP_URL` en el build. Documentado en
      `deploy/README.md` §6 (tres registros DNS, variables horneadas) y
      `docs/mobile-release.md` (distribución web). `.env.staging.example` y
      `deploy/.env.production.example` traen `RESIDENT_APP_HOST`.
- [x] 6.3 Enlace desde el dashboard. `AuthShell` muestra "¿Eres residente? Abre la app en
      tu teléfono" bajo el formulario de login, registro y recuperación, apuntando a
      `CONFIG.RESIDENT_APP_URL`. Sin `VITE_RESIDENT_APP_URL` el enlace no se dibuja: un
      despliegue sin PWA no queda con una URL muerta.
- [x] 6.4 Crear el registro A de `residente.<dominio>` y desplegar en staging con
      `RESIDENT_APP_HOST` en `.env.staging`. Sin esa variable Compose falla a propósito
      (`falta RESIDENT_APP_HOST`) antes de que Caddy intente el certificado. Hecho: el
      dominio `residente.zimaseguridad.com.co` está en staging con certificado y sirve la
      PWA. El primer `deploy/update.sh` falló justamente por la guarda, que es el
      comportamiento buscado.
- [x] 6.5 Aviso de instalación dentro de la PWA cuando corre en el navegador
      (`display-mode: browser`). `src/lib/install.web.ts` escucha `beforeinstallprompt`
      (con `preventDefault()`) y lo reofrece desde un botón propio; la forma compartida
      está en `src/lib/install.types.ts` y `src/lib/install.ts` es el no-op nativo.
      `src/components/install-card.tsx` se dibuja en el login (bajo el formulario) y en
      la portada del residente, con `variant="secondary"` para no competir con
      "Ingresar". Sin el evento cae a la instrucción manual: iOS "Compartir → Añadir a
      pantalla de inicio", Android "menú → Instalar aplicación". En escritorio sin el
      evento no se muestra, porque ahí la barra de direcciones ya ofrece instalar.
      "Ahora no" persiste en `localStorage` (`zima.install.dismissed`) y con
      `display-mode: standalone` el aviso no existe. Verificado con Playwright sobre el
      export: UA de iPhone → texto de Compartir; evento sintético → botón "Instalar";
      descartar y recargar sigue oculto; sin desborde horizontal en 390 px.
      Corrección posterior (probado en el despliegue): el aviso se veía en el login y
      desaparecía al entrar a la app. El evento se guardaba en el estado del hook, y la
      pantalla del login se desmonta al navegar, así que la instancia de la portada nunca
      lo recibía (`beforeinstallprompt` se dispara una sola vez por carga). Ahora el
      evento vive en un store de módulo con `useSyncExternalStore` y los listeners se
      registran al importar el módulo; `appinstalled` deja `installed` en el store para
      que el aviso no reaparezca como instrucción manual después de instalar.
      Ajuste de jerarquía: "Ahora no" pasó de botón fantasma a enlace chico y subrayado
      (estilo `ui.link`, 36 px de alto con área de toque ampliada). En la captura de iPhone
      ocupaba una fila entera y competía con la instrucción de Compartir; ahora la tarjeta
      queda compacta y la instalación es lo único que resalta.
- [x] 6.6 Verificar instalación real: Chrome Android (instalable) e iOS Safari
      ("Añadir a pantalla de inicio"), con el rol guardia rechazado en web y la hoja
      nativa de compartir disponible por HTTPS. Hecho en iPhone: la app se agregó a la
      pantalla de inicio, abrió como aplicación instalada, se creó un pase con QR en modo
      residente y se compartió el link desde la PWA. Queda como humo de lanzamiento la
      instalación desde Chrome Android; es el único sistema sin probar y no cambia el
      código de la tarjeta (en Android usa el camino de `beforeinstallprompt`).
