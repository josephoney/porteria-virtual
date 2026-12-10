## ADDED Requirements

### Requirement: Offline shell after the first visit

Después de la primera visita con red, la PWA del residente MUST abrir desde el caché del
service worker cuando el dispositivo no tenga conexión, y MUST NOT servir respuestas de
`/api/**` desde caché: el API sigue siendo la única fuente de verdad y un stream cacheado
mentiría.

- Los bundles de `/_expo/static/**` son cache-first porque llevan hash en el nombre.
- La navegación es network-first con respaldo en `index.html` (la app es un SPA).
- Cuando hay una versión nueva lista, la app MUST avisar y dejar que el usuario actualice;
  el service worker no se activa en silencio sobre una sesión abierta.

#### Scenario: Opening the app without connection

- **WHEN** el residente abre la PWA instalada sin conexión después de haberla usado con red
- **THEN** la app carga desde el caché y muestra las pantallas ya visitadas
- **AND** las pantallas que dependen del API muestran un estado explícito de "sin conexión"
  en lugar de datos inventados o un spinner infinito

#### Scenario: API is never cached

- **WHEN** el service worker intercepta una petición a `/api/**`, incluido
  `/api/bitacora/stream`
- **THEN** la petición va siempre a la red y no se escribe ni se lee del caché

#### Scenario: Update notice

- **WHEN** el despliegue publica un bundle nuevo y el navegador descarga el service worker
  actualizado
- **THEN** la app muestra un aviso para recargar con la versión nueva en vez de mezclar
  pantallas de dos builds
