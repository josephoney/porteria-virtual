# Proposal: Notificaciones en la app Zima QR Access

## Why

El residente se entera de un ingreso solo si abre la app y entra al pase. Con el QR
dinámico el visitante puede llegar sin aviso previo y una salida faltante no se comunica
a nadie. El backend de notificaciones (`add-notification-service`) ya está especificado:
crea la notificación, la entrega in-app por Socket.io y expone el registro de
dispositivos push. Falta el lado de la app: registrar el dispositivo, mostrar la lista y
llevar al residente a la pantalla correcta.

Este change es el único pendiente de notificaciones de la app: los **pases recurrentes ya
están implementados** en `app/create.tsx` (modo "Recurrente" con días y vigencia) y no se
repiten aquí, y el **autorizador delegado no requiere un selector en la app** porque cada
integrante entra con su propio correo y el pase queda a su nombre (ver
`add-delegated-subusers`).

## What Changes

- Registrar el Expo Push Token en `/api/me/push-devices` con `platform = 'expo'`,
  manejar la rotación y dar de baja el dispositivo al cerrar sesión.
- Pantalla de notificaciones con leída/no leída, agrupada por fecha.
- Campana con badge de no leídas en el encabezado que define `add-zima-app-shell`.
- Deep links: ingreso, salida, rechazo y salida faltante abren el pase; las alertas de
  turno abren el turno.
- Preferencias mínimas: activar o desactivar push desde la pantalla; el silencio por
  horario se configura en el dashboard.
- **Non-goals:** no implementa el servicio de notificaciones, ni el correo, ni el centro
  de notificaciones del dashboard (eso es `add-notification-service`).

## Capabilities

### New Capabilities

- `zima-notifications`: push, lista, badge y deep links.

### Modified Capabilities

Ninguna. La campana vive en el encabezado que define `add-zima-app-shell`; si ese change
no está implementado todavía, la campana se agrega a la pantalla de inicio y se mueve
después.

## Impact

- **App**: `app.json` (plugin `expo-notifications`), `src/notifications/*`, pantalla de
  notificaciones y el encabezado.
- **API**: consume `/api/me/push-devices` y `GET /api/me/notifications`.
- **Depende de**: `add-notification-service` (servicio, preferencias y entrega) y
  `add-zima-app-shell` (encabezado y navegación por pestañas).
- **Prioridad:** P2, después de `add-delegated-subusers`.
