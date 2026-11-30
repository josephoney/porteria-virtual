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
- **Turnos del día** por acceso: solo los guardias **asignados** a ese acceso, con
  los activos arriba, badge animado y hora de entrada.
- **Detalle del guardia** al hacer clic en su fila: nombre completo, cédula,
  teléfono, RH, jefe y contacto de emergencia.
- **Perfil del guardia**: lo completa el propio guardia en su sesión y también lo
  pueden editar los administradores desde la edición del usuario. En el primer
  ingreso se pide nombre y apellido; el resto es opcional y se sugiere completarlo.
- **Bitácora del día** del acceso, que incluye ingresos, salidas, denegaciones y
  eventos de turno, y se reinicia a medianoche local.
- **Histórico de turnos** en **Análisis**, debajo de «Bitácora de ingresos», con
  filtros y exportación; lo ven `org_admin` y `community_admin`.
- El operador queda fuera de alcance por ahora.

## Impact

- Ruta `/guard` y `GuardPanel`.
- Tabla `guard_profiles` y edición en el alta/perfil del usuario.
- Endpoints de roster, perfil, histórico y exportación.
- Nueva sección de Análisis.
- Specs: `guard-operations` (nueva), `guard-shifts`, `access-log-views`,
  `guard-dashboard`, `database-schema`, `shared-types`.
