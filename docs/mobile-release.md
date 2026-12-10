# Release móvil — Zima QR Access

## Estado actual

- Expo SDK 58, `expo-router`, TypeScript.
- Bundle/package: `com.porteria.zimaqraccess`.
- Scheme de deep link: `zima-qr-access://`.
- `app.json` ya no permite tráfico HTTP en claro ni `NSAllowsArbitraryLoads`.
- `eas.json` con perfiles `development`, `preview` y `production`.
- Cámara: `expo-camera` con permiso `CAMERA` (sin micrófono en Android).
- Iconos y splash versionados: `assets/icon.png`, `assets/adaptive-icon.png` y
  `assets/splash-icon.png` (plugin `expo-splash-screen`, fondo `#0B1220`).

## Requisitos previos

- Cuenta Expo/EAS y `eas-cli` (`npm i -g eas-cli` o `pnpm dlx eas-cli`).
- Cuenta de Google Play Console para Android.
- Apple Developer Program para iOS/TestFlight.
- API pública con HTTPS y `EXPO_PUBLIC_API_URL` apuntando a ella.
- Iconos y splash ya versionados en `app.json` y `assets/`; falta un favicon propio si se
  publica la versión web.

## Variables

`apps/zima-qr-access/.env` (local) o variables de EAS:

```env
EXPO_PUBLIC_API_URL=https://app.<dominio>
EXPO_PUBLIC_ENV=production
```

No uses `localhost` ni una IP LAN en un build de producción.

## Perfiles EAS

| Perfil        | Salida           | Uso                                |
| ------------- | ---------------- | ---------------------------------- |
| `development` | APK + dev client | Desarrollo con cámara y debugging. |
| `preview`     | APK              | QA interna / sideload.             |
| `production`  | AAB (Android)    | Google Play.                       |

`appVersionSource: remote` y `autoIncrement` en producción: EAS gestiona `versionCode`/`buildNumber`.

## Build Android

```bash
cd apps/zima-qr-access

# Login único
eas login

# APK interno para QA
eas build --profile preview --platform android

# AAB para Play Store
eas build --profile production --platform android
```

El APK de `preview` se comparte por link interno. El AAB de `production` se sube a Play Console (Internal testing → Closed → Production).

## Build iOS

```bash
eas build --profile production --platform ios
eas submit --platform ios --profile production
```

Requiere Apple ID, equipo, certificados y provisioning. Para QA usar TestFlight (Internal testing).

## Submit Android

1. Crear la app en Play Console con el package `com.porteria.zimaqraccess`.
2. Configurar `eas.json` → `submit.production.android.serviceAccountKeyPath` con la service account de Play.
3. Ejecutar:

```bash
eas submit --platform android --profile production
```

## Distribución web (PWA del residente)

Además del APK, el residente puede usar la app desde el navegador y añadirla a la
pantalla de inicio. Es el canal recomendado para residentes: no pasa por tiendas y se
actualiza sola.

- Vive en su **propio subdominio** (`RESIDENT_APP_HOST`, p. ej.
  `residente.<dominio>`), no bajo una ruta del dashboard: el export de Expo pide
  assets absolutos (`/_expo/static/**`) y el manifiesto declara `start_url` y `scope`
  en `/`.
- El build lo hace `deploy/web.Dockerfile` (`expo export -p web` → `/srv/movil`) y Caddy
  lo sirve; el API se proxya en el mismo host, así que el teléfono no hace peticiones
  cruzadas.
- `EXPO_PUBLIC_API_URL` se hornea en el bundle: tiene que ser la URL pública del
  subdominio en el momento del build, no un valor de runtime.
- En el navegador solo funciona el **modo residente**. El guardia necesita la cámara
  nativa y, en iOS, `BarcodeDetector`, que Safari no implementa.
- Instalación: Chrome Android ofrece "Instalar app"; en iOS Safari es "Añadir a
  pantalla de inicio". Sin service worker (Fase 2) no hay arranque offline.

```bash
# equivalente local del build de la imagen
cd apps/zima-qr-access
EXPO_PUBLIC_API_URL=https://residente.<dominio> pnpm web:export
```

## QA en dispositivo (MVP)

Con el APK de `preview` instalado y un entorno con QR dinámico habilitado:

- [ ] Login residente y creación de un pase `entry_only`.
- [ ] Compartir el link y abrirlo en otro teléfono.
- [ ] El QR del detalle y el del link rotan.
- [ ] Login guardia y escaneo del QR.
- [ ] Confirmar el ingreso y verificar el estado del pase.
- [ ] Rechazar un escaneo y verificar que el pase sigue activo.
- [ ] Pase `entry_exit` completo: entrada y salida.
- [ ] Placa del vehículo y `locationPath` visibles en el resultado del escaneo.
- [ ] Regenerar el link después de “perder” el teléfono.
- [ ] `community_admin` ve el aviso de usar el dashboard.

## Checklist antes de publicar

- [ ] `EXPO_PUBLIC_API_URL` HTTPS y accesible desde redes móviles.
- [ ] `eas.json` con `production` y `autoIncrement`.
- [x] Icono, adaptive icon y splash definitivos.
- [ ] Nombre visible “Zima QR Access” y descripción de tienda.
- [ ] Política de privacidad publicada (cámara, documento de visitante, retención): declarar que el número de documento se anonimiza pasado el plazo que define la organización (30, 60 o 90 días) y que el registro de la visita se conserva (ver `docs/tratamiento-datos-personales.md`).
- [ ] Permiso de cámara explicado en la ficha de tienda.
- [ ] Deep link `zima-qr-access://` probado.
- [ ] Login residente/guardia, turno, escaneo, confirmación y rechazo probados en dispositivo real.
- [ ] Crash reporting configurado (Sentry/Expo) o decisión explícita de no usarlo en v1.
- [ ] Plan de actualización: versionCode/buildNumber y compatibilidad con API v1.

## Notas

- La cámara requiere un **development build** o un build nativo; Expo Go sirve para probar el resto, pero no es el canal de distribución.
- El modo guardia solo acepta rol `guard`; `operator` y `community_admin` caen en `no-mode` y deben usar el dashboard.
- El QR del residente rota cada 20 s y el token vive 24 s. No sirve una captura de pantalla.
