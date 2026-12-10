# Proposal: PWA para residentes de Zima QR Access

## Why

Hoy el residente necesita instalar el APK (EAS, distribución interna) para crear y
compartir pases. La app Expo no tiene destino web: `react-native-web` y
`@expo/metro-runtime` no están instalados y `app.json` no declara bloque `web`, así que
no existe forma de entrar desde un navegador ni de instalar la app desde el propio sitio.

Publicar el modo residente como PWA elimina la instalación por APK para ese rol. El
escaneo del guardia se queda en la app móvil, que es donde la cámara nativa y la
detección de códigos son confiables.

## What Changes

- **Destino web del mismo proyecto** (`apps/zima-qr-access`): `react-native-web`,
  `@expo/metro-runtime`, `web.bundler: metro` y `web.output: single`. Un solo código y
  dos artefactos: APK/AAB por EAS y build web por `expo export -p web`.
- **App instalable**: `public/manifest.webmanifest`, íconos 192/512/maskable,
  `apple-touch-icon` y `app/+html.tsx` con `manifest`, `theme-color`, metas de iOS y el
  fondo `#0B1220`.
- **Alcance residente en web**: si el rol es `guard`, la PWA muestra una pantalla que
  remite a la app móvil en vez de abrir las pestañas de guardia. El residente conserva
  Inicio, Mi unidad y Accesos.
- **CORS de desarrollo**: `CORS_ORIGINS` acepta el origen de Metro web (`:8081`) para
  probar la PWA en local.
- **Fases posteriores, en este mismo change**: service worker y shell offline (Fase 2),
  paridad web de crear y compartir pase (Fase 3) y despliegue en Caddy (Fase 4).
- **Non-goals:** no reemplaza el APK ni el escaneo del guardia, no agrega notificaciones
  push, no habilita modo offline de datos, no rediseña ninguna pantalla, no crea una
  segunda aplicación y no modifica el API, el dashboard ni el kiosco.

## Capabilities

### New Capabilities

- `zima-resident-pwa`: build web instalable de Zima QR Access, manifiesto e íconos, y
  restricción del modo residente en el navegador.

### Modified Capabilities

- Ninguna. Navegación, autenticación y creación de pases conservan su contrato; el APK
  mantiene las pestañas de guardia y el escáner.

## Impact

- **App**: `apps/zima-qr-access/app.json`, `package.json`, `app/+html.tsx` (nuevo),
  `public/**` (nuevo), `app/(tabs)/_layout.tsx` y `app/app-movil.tsx` (nuevo).
- **Configuración**: `.env` y `.env.example` (origen `:8081` en `CORS_ORIGINS`).
- **Despliegue**: pendiente en Fase 4 (bloque en el `Caddyfile`, subdominio y origen de
  producción en `CORS_ORIGINS`).
- **Nativo**: sin cambios de comportamiento; el bundle nativo no incluye `public/` ni
  `+html.tsx`.
