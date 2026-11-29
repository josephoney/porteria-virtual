# Proposal: bitácora en vivo para el consolidado de administración

## Why

La bitácora abría el stream sólo cuando se elegía una comunidad. En «Todas las
comunidades» (admin de organización) y en la bitácora de plataforma, las acciones
del guardia aparecían con el sondeo de respaldo, no al instante. Además, un
`org_admin` podía pedir el stream de una comunidad de otra organización.

## What Changes

- El stream acepta peticiones **sin `communityId`**.
- Admin de organización: recibe únicamente eventos de las comunidades de su org.
- Plataforma: recibe todos.
- Admin de organización con una comunidad concreta: se valida que sea de su org.
- El hook del dashboard conecta sin filtro cuando la vista está en «Todas».

## Impact

- `GET /api/bitacora/stream` y `useBitacoraStream`.
- Sin cambios de datos ni de otras superficies.
