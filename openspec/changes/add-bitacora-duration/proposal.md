# Proposal: duración del uso en el detalle

## Why

El detalle muestra la acción y los usos del pase, pero no cuánto tiempo estuvo la
persona dentro. Para una auditoría ese dato se calcula con la entrada y la salida
del mismo uso, y hoy hay que restarlo a mano.

## What Changes

- La sección **Acceso** agrega **Duración** al frente de **Acción**.
- La duración se calcula con la entrada y la salida del mismo uso (mismo pase):
  `salida − entrada`.
- Si el uso todavía no tiene salida, muestra `—`.
- Se presenta en horas y minutos (`1 h 05 min`), o minutos si es corto.

## Impact

- `GET /api/bitacora/:id` agrega `passDurationSeconds` al detalle.
- Solo el dashboard consume el campo.
