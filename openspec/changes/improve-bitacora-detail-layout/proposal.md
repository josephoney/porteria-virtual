# Proposal: detalle de bitácora por pestañas

## Why

El detalle de un movimiento es un diálogo de una sola columna con scroll: primero
una rejilla de dieciséis campos, después la evidencia, el resumen, la novedad y por
último los comentarios. Para leer la novedad o comentar hay que atravesar toda la
rejilla y las fotos, y en pantallas pequeñas el contenido queda muy apretado.

## What Changes

- El diálogo se ensancha y se organiza en **pestañas**: Detalles, Novedades y
  comentarios, Evidencia.
- **Cabecera de resumen** fija: visitante, badges de acción y resultado, fecha y
  acceso, para identificar el movimiento sin abrir nada.
- La pestaña de **Detalles** agrupa los campos por bloques (acceso, autorizador,
  visitante, reglas) en vez de una lista plana.
- **Novedades y comentarios** viven juntos y se alcanzan con un clic, sin pasar por
  las fotos.
- La **Evidencia** queda en su propia pestaña, con la galería y el visor.
- En móvil las pestañas se apilan y la cabecera se mantiene visible.

## Impact

- Solo el dashboard: `AccessBitacoraView` y el componente de pestañas.
- Sin cambios de API ni de datos.
