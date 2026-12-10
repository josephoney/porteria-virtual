# Tasks: shell offline de la PWA del residente

Movidas desde `add-resident-pwa` (sección 4) el 2026-12-10: el change original cierra la
Fase 1 instalable sin service worker y estas tres tareas quedaban bloqueando su archivo.

- [ ] 4.1 `public/sw.js` con cache-first para `/_expo/static/**`, network-first para
      navegación con fallback a `index.html`, y **network-only** para `/api/**` incluido
      `/api/bitacora/stream`.
- [ ] 4.2 Registrar el service worker solo en build de producción, con `skipWaiting` y
      aviso de versión nueva.
- [ ] 4.3 Estado explícito de "sin conexión" en las pantallas que dependen del API, sin
      mostrar datos falsos.

## Cierre

- [ ] 5.1 Delta de spec: agregar el requisito "Offline shell after the first visit" a
      `zima-resident-pwa` antes de archivar, de modo que la capacidad refleje lo que quedó
      implementado.
- [ ] 5.2 Verificar sobre el export servido: primera visita con red, segunda visita con el
      navegador en modo offline abre la app, `/api/**` nunca se sirve desde caché y una
      versión nueva del bundle muestra el aviso de actualización.
- [ ] 5.3 `expo export -p web`, `tsc --noEmit`, `prettier --check` y
      `openspec validate add-resident-pwa-offline --strict`.
