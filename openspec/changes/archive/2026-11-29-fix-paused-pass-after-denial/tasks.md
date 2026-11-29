# Tasks: pausa del QR tras denegación

## 1. Datos

- [x] 1.1 Migración `0045_pass_qr_pause` con `qr_paused_at` y `qr_paused_reason`.
- [x] 1.2 Esquema Drizzle.

## 2. Dominio

- [x] 2.1 `rejectScan` pausa el pase en una denegación de entrada.
- [x] 2.2 `scanPass` y `confirmScan` bloquean entradas de un pase pausado.
- [x] 2.3 `resumePassQr` y `POST /api/passes/:id/resume`.
- [x] 2.4 Estado `paused` en `passTicketState` y campo en las respuestas.

## 3. Superficies

- [x] 3.1 Dashboard residente: badge rojo «Pausada» y botón Reactivar QR.
- [x] 3.2 App de guardia y página pública: motivo y estado pausado.
- [x] 3.3 Bitácora: motivo `pass_paused`.

## 4. Pruebas

- [x] 4.1 Integración: denegar pausa, escanear bloquea, reactivar libera.
- [x] 4.2 Ticket en estado pausado.
