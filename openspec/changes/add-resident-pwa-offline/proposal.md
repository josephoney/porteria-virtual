# Proposal: Shell offline de la PWA del residente

## Why

`add-resident-pwa` dejó la Fase 1 (instalable, con aviso propio de instalación) cerrada y
en producción de pruebas, pero sin service worker. Eso alcanza para instalar y usar la app
con red, y es lo que se verificó en el despliegue. Con el uso real aparece el hueco: si el
residente abre la PWA sin conexión (ascensor, garaje, datos caídos), el navegador no tiene
con qué pintar la app y muestra su propia página de error.

Este change saca del change original las tres tareas de shell offline para no bloquear su
cierre con trabajo que todavía no hace falta en producción.

## What Changes

- `public/sw.js`: cache-first para `/_expo/static/**` (los bundles con hash no cambian),
  network-first para navegación con fallback a `index.html`, y **network-only** para
  `/api/**`, incluido `/api/bitacora/stream` (un stream cacheado mentiría).
- Registro del service worker solo en build de producción, con `skipWaiting`, `clients.claim`
  y aviso de versión nueva cuando hay un `waiting` listo.
- Estado explícito de "sin conexión" en las pantallas que dependen del API, sin mostrar
  datos falsos ni dejar la app en un spinner infinito.

## Non-goals

- Offline de escritura: no se crean pases ni se escanea sin red. El API sigue siendo la
  única fuente de verdad.
- Push: no hay Web Push acá; eso depende del lado nativo (`add-zima-app-notifications`).
- Cachear respuestas de `/api`: prohibido, excepto assets estáticos.

## Capabilities

### New Capabilities

Ninguna. Cuando el shell exista, agrega el requisito "Offline shell after the first visit"
a `zima-resident-pwa` en el delta de este change, para que se archive con evidencia.

### Modified Capabilities

Ninguna todavía.

## Impact

- **App**: `apps/zima-qr-access/public/sw.js`, `public/index.html` (registro), un hook de
  estado de red y avisos en las pantallas que consultan el API.
- **Despliegue**: `deploy/Caddyfile` ya sirve `/srv/movil`; el service worker necesita
  `Cache-Control` correcto para `sw.js` (sin cache) y la ruta en la raíz del origen.
- **Riesgo principal**: un service worker mal invalidado deja versiones viejas pegadas en
  el teléfono. Mitigación: `skipWaiting` + botón explícito de actualización y `sw.js`
  siempre sin cache.
