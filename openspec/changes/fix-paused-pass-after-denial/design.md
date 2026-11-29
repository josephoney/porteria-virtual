# Design: pausa del QR tras una denegación

## Modelo

```
access_passes
  + qr_paused_at      timestamptz null   (null = QR habilitado)
  + qr_paused_reason  varchar(40) null
```

- La pausa es independiente de `status`: un pase `active` puede estar pausado.
- Se pausa solo cuando el guardia deniega una **entrada**.
- Reactivar (`resume`) limpia ambos campos; no toca fechas, usos ni presencia.

## Flujo

1. Guardia escanea → escaneo pendiente.
2. Guardia deniega la entrada → escaneo `rejected`, bitácora `pass_rejected` y
   `qr_paused_at = now` en el pase.
3. Un nuevo escaneo de entrada → denegado con `pass_paused` y entrada
   `scan_denied` en la bitácora.
4. El residente abre el pase, ve el estado rojo «Pausado» y pulsa **Reactivar
   QR** → `POST /api/passes/:id/resume` limpia la pausa.
5. El siguiente escaneo vuelve a evaluar las reglas normales.

## Ticket

`passTicketState` gana `kind: 'paused'` con tono `danger`, etiqueta «Pausado»,
icono y detalle. Se evalúa después de revocado/vencido/usado y antes de
«Adentro» o «Pendiente». Las superficies (app, web pública, dashboard) ya
consumen el helper, así que el estado aparece en todas.

## Bordes

- Denegar una salida no pausa.
- Un pase pausado y luego revocado muestra «Revocado» (la prioridad manda).
- La rotación automática del token no reactiva: solo el botón del residente.
- La pausa aplica a entradas; la salida de alguien que ya está dentro no se bloquea.
