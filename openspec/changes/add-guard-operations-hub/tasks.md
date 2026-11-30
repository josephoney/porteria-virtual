# Tasks: centro de operación del guardia

## 1. Acceso y selectores

- [ ] 1.1 Permitir `community_admin` en la ruta `/guard` y verificar el alcance por comunidad.
- [ ] 1.2 Selector de comunidad (solo org_admin) y selector de acceso, con la selección en la URL.
- [ ] 1.3 Estados vacíos: sin acceso, acceso inactivo, comunidad sin accesos.

## 2. Datos y API

- [ ] 2.1 Migración y esquema `guard_profiles` (RH, jefe, emergencia, auditoría).
- [ ] 2.2 Endpoint de roster por acceso y fecha: asignados, relevos, activos, en otro acceso.
- [ ] 2.3 Endpoint de detalle del guardia (perfil + turnos del día) con permisos por comunidad.
- [ ] 2.4 Edición del perfil con evento de auditoría y sin valores sensibles.
- [ ] 2.5 Histórico de turnos con filtros de acceso, guardia, rango y estado.

## 3. Interfaz

- [ ] 3.1 Reorganizar el panel del admin: selectores arriba, roster, pestañas; quitar «Turno actual» y «Guardias activos» solo para admin.
- [ ] 3.2 Roster con badge «Activo» animado (respeta `prefers-reduced-motion`), entrada, relevo, otro acceso y orden pedido.
- [ ] 3.3 Detalle del guardia en panel lateral/diálogo con todos los campos y `—` cuando falten.
- [ ] 3.4 Bitácora del día del acceso, con reinicio a medianoche local.
- [ ] 3.5 Pestaña de turnos histórica con filtros y estado «En curso».
- [ ] 3.6 Mantener el panel propio del guardia (iniciar, cambiar, cerrar turno).

## 4. Pruebas y documentación

- [ ] 4.1 Integración: roster (asignado, relevo, activo, otro acceso), detalle y permisos.
- [ ] 4.2 Integración: histórico con rango, turno que cruza medianoche y turno abierto.
- [ ] 4.3 E2E: community admin entra a `/guard`, elige acceso, ve roster, abre el detalle y consulta la bitácora del día.
- [ ] 4.4 E2E: el guardia sigue pudiendo iniciar y cerrar su turno.
- [ ] 4.5 Docs del centro de operación y del perfil del guardia.
- [ ] 4.6 `tsc`, `eslint` y `openspec validate --strict`.
