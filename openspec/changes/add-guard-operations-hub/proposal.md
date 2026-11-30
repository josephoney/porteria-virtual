# Proposal: centro de operación del guardia

## Why

La sección de Guardia mezcla la vista del propio guardia con la del administrador.
El admin de comunidad ni siquiera puede entrar (`/guard` solo permite `org_admin` y
`guard`), no hay selector de acceso, y la información del guardia se limita a su
nombre: no se ve su cédula, teléfono, RH, jefe ni contacto de emergencia. La
bitácora del día y el histórico de turnos tampoco están separados.

## What Changes

- **Acceso del admin de comunidad** a `/guard`, con su comunidad fija.
- **Selector de acceso** al lado del selector de comunidad (que solo ve el
  `org_admin`).
- **Turnos del día** por acceso: guardias asignados y guardias que trabajaron hoy,
  con los activos arriba, badge animado y hora de entrada.
- **Detalle del guardia** al hacer clic en su fila: nombre completo, cédula,
  teléfono, RH, jefe y contacto de emergencia.
- Se eliminan las tarjetas «Turno actual» y «Guardias activos» **para el admin**
  (el badge y la lista ya lo muestran). El guardia conserva sus controles de turno.
- **Bitácora del día** del acceso, que se reinicia a medianoche local.
- **Bitácora de turnos** histórica, con rango de fechas, guardia y acceso.
- Nuevos datos de perfil del guardia y sus endpoints, con visibilidad restringida.

## Impact

- Ruta `/guard` y `GuardPanel`.
- Nuevas columnas o tabla de perfil del guardia.
- Endpoints de roster, perfil y turnos con filtros.
- Specs: `guard-operations` (nueva), `guard-shifts`, `access-log-views`,
  `guard-dashboard`, `database-schema`, `shared-types`.
