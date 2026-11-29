# Proposal: detalle de bitácora por pestañas

## Why

El detalle de un movimiento es un diálogo de una sola columna con scroll: primero
una rejilla de dieciséis campos, después la evidencia, el resumen, la novedad y por
último los comentarios. Para leer la novedad o comentar hay que atravesar toda la
rejilla y las fotos, y en pantallas pequeñas el contenido queda muy apretado.

## What Changes

- El diálogo se ensancha y se organiza en **dos pestañas**: Detalle y Novedades y
  comentarios.
- **Cabecera de resumen** fija: visitante, badges de acción y resultado, fecha y
  acceso, para identificar el movimiento sin abrir nada.
- Los campos se muestran en una línea (`Campo: valor`) manteniendo la rejilla de
  dos columnas.
- La pestaña de **Detalle** agrupa los campos por bloques (acceso, autorizador,
  visitante, reglas) y al final incluye la **Evidencia** antes de los detalles
  técnicos.
- **Novedades y comentarios** viven juntos en su pestaña, sin pasar por la rejilla
  ni por las fotos.
- En móvil las pestañas se apilan y la cabecera se mantiene visible.

## Impact

- Solo el dashboard: `AccessBitacoraView` y el componente de pestañas.
- Sin cambios de API ni de datos.
