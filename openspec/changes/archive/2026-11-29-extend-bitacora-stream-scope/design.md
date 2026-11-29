# Design: bitácora en vivo para el consolidado

## Decisiones

- **Sin `communityId`**: el stream se abre en modo consolidado. El servidor decide
  el alcance; el cliente no manda una lista de comunidades.
- **Filtro por organización**: al conectar, se cargan los ids de las comunidades de
  la organización y el evento se reenvía sólo si pertenece al conjunto. Es una
  lectura barata y evita exponer actividad de otras organizaciones.
- **Plataforma**: `isPlatformAdmin` recibe todos los eventos.
- **Comunidad concreta**: se mantiene el filtro por id y se agrega la validación de
  organización para `org_admin`, que antes podía pedir una comunidad ajena.
- **Cliente**: `useBitacoraStream` omite el parámetro cuando la vista está en
  «Todas las comunidades»; el resto del manejo (reintento, 401, heartbeat) no
  cambia.

## Bordes

- Un `org_admin` sin comunidades configuradas no recibe eventos.
- Un usuario sin permiso consolidado recibe `400`, igual que antes cuando faltaba
  `communityId`.
- El sondeo de respaldo sigue activo si el stream se cae.
