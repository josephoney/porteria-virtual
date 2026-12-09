# Pases y QR: estados, pausa y actualización en vivo

## Estado del pase

El estado se deriva de tres cosas independientes:

| Campo | Valores | Qué significa |
|---|---|---|
| `status` | `active`, `used`, `revoked`, `expired` | ciclo de vida del pase |
| `presence_state` | `outside`, `inside` | el visitante ya entró y no ha salido |
| `qr_paused_at` | fecha o nulo | el guardia denegó la entrada: el QR no autoriza hasta reactivar |

Un pase puede estar **activo y pausado** a la vez. La pausa no toca fechas, usos ni
presencia.

## Ticket y badges

El ticket (`passTicketState` en `@porteria/shared`) produce el estado legible con
etiqueta, icono y tono. Los badges usan los helpers compartidos
`passStatusTone` y `passStateBadge` para que el color sea el mismo en la app, la
web pública y el dashboard:

| Situación | Badge principal | Subestado | Color |
|---|---|---|---|
| Activo, afuera | Activo | Fuera | verde + neutro |
| Activo, adentro | Activo | Dentro | verde + naranja |
| Activo, pausado | Activo | Pausado | verde + rojo |
| Revocado | Revocado | — | rojo |
| Usado / vencido | Usado / Vencido | — | neutro |

El subestado se muestra sólo cuando el pase está activo.

## Denegación de un ingreso

1. El guardia rechaza la entrada (`POST /api/access/scans/:id/reject`).
2. El escaneo queda `rejected` y la bitácora guarda `pass_rejected` con el motivo.
3. El pase recibe `qr_paused_at` y `qr_paused_reason`.
4. Un nuevo escaneo de entrada responde denegado con `pass_paused` y escribe
   `scan_denied` en la bitácora.
5. Denegar una **salida** no pausa el pase.

## Reactivación

Sólo el dueño del pase (propietario, arrendatario o residente) puede reactivarlo:

```
POST /api/passes/:id/resume
```

Limpia `qr_paused_at` y `qr_paused_reason`, deja el evento `pass.qr_resumed` y
publica el cambio por el stream de pases. La **rotación automática del token no**
reactiva: hace falta la acción del residente.

Superficies:

- **Dashboard del residente**: badge «Pausada», ícono de reactivar en la fila y
  botón «Reactivar QR» en el diálogo del QR.
- **App Expo en modo residente**: el detalle del pase muestra «QR pausado» y
  «Reactivar QR»; mientras está pausado no se genera el código. La app no dibuja el
  QR: el que lo muestra es el invitado desde el link compartido.
- **Web pública del pase**: muestra el estado pausado en rojo (el visitante no
  puede reactivar).

## Actualización en vivo

- **Pases (residente)**: `GET /api/passes/stream` publica cambios del dueño. El
  dashboard de residente recarga la lista al recibir un evento; por eso una
  denegación o una reactivación se ven sin recargar.
- **Bitácora (administración)**: `GET /api/bitacora/stream` publica cada entrada
  nueva. El scope depende del perfil:
  - con `communityId`: sólo esa comunidad;
  - admin de organización sin `communityId`: las comunidades de su org;
  - plataforma: todas.
- La app móvil no mantiene streams: recarga al enfocar la pantalla y, el detalle,
  cada 20 s.

## Endpoints relacionados

```
GET  /api/passes/:id/qr              token rotativo del residente
POST /api/passes/:id/revoke
POST /api/passes/:id/resume          limpia la pausa
GET  /api/passes/:id                 incluye qrPausedAt
GET  /api/passes/stream              eventos del dueño
GET  /api/bitacora/stream            eventos por comunidad / org / plataforma
```

## Bordes

- Pausado y luego revocado o vencido: el estado final tiene prioridad («Revocado»,
  «Vencido»).
- La pausa no expira sola: dura hasta que el residente reactive.
- La pausa aplica a entradas; la salida de alguien que ya está dentro no se bloquea.
- Si varias personas del mismo pase (acompañantes) están en la fila, el guardia
  puede denegar la entrada y el QR queda pausado para todos.

## Archivos clave

- `packages/shared/src/utils/pass-ticket-state.ts`
- `packages/shared/src/utils/pass-status-badge.ts`
- `server/api/src/services/access-scan.service.ts`
- `server/api/src/services/pass.service.ts`
- `server/api/src/routes/bitacora.routes.ts`
- `apps/dashboard/src/pages/ResidentAuthorizationsPage.tsx`
- `apps/zima-qr-access/app/pass/[id].tsx`
