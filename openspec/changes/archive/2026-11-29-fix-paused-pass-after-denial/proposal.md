# Proposal: pausar el QR cuando el guardia deniega el ingreso

## Why

Si el guardia deniega un ingreso, el pase sigue activo y el QR se puede volver a
escanear como si nada hubiera pasado. La decisión del guardia se pierde y el
visitante puede intentar entrar de nuevo con el mismo código.

## What Changes

- Al denegar un **ingreso**, el pase queda **pausado**: el QR deja de autorizar
  entradas hasta que el residente lo reactive.
- La pausa no cambia el estado del pase (`active`) ni sus fechas: es un estado
  aparte (`qr_paused_at`).
- El residente ve el estado **«Pausado»** en rojo y un botón para reactivar el QR.
- El guardia, al escanear un pase pausado, recibe la denegación con el motivo
  `pass_paused`.
- La bitácora registra la denegación con ese motivo.
- La pausa aplica solo a la entrada; una salida denegada no pausa el pase.

## Impact

- `access_passes`: dos columnas nuevas.
- `pass-ticket`: nuevo estado de ticket.
- API de pases: endpoint de reactivación y campo nuevo en las respuestas.
- Dashboard, app de guardia y página pública: nuevo estado y mensajes.
