# Proposal: contexto del autorizador y notas en la bitácora

## Why

La bitácora muestra solo el **nombre** de quien autoriza. En una comunidad con dos
personas del mismo nombre y distinta unidad, el registro no permite saber quién
autorizó. Tampoco hay, en la vista, una lectura rápida de la acción (ingresó,
salió, rechazado) ni de cuántas notas, novedades o fotos tiene cada movimiento.

## What Changes

- Cada entrada guarda, al momento de escribirla, la **unidad de residencia**,
  **documento** y **teléfono** de quien autoriza.
- La columna «Autorizó» muestra `Nombre · Unidad`; el detalle añade unidad,
  documento y teléfono.
- La columna «Observación» acompaña el resumen con un **badge de acción**:
  Ingresó (verde), Salió (azul), Rechazado (rojo).
- La columna «Comentarios» pasa a **«Notas»**: tres contadores con icono y tooltip
  — comentarios, novedades y fotos —, incluidos los ceros.

## Impact

- `bitacora_entries`: columnas de contexto del autorizador.
- Lectura de la bitácora: contadores por fila (comentarios, novedades, fotos).
- Dashboard: badges y columna de notas.
- Sin cambios en el flujo de guardia ni en el de residentes.
