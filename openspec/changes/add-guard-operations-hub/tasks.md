# Tasks: centro de operación del guardia

## 1. Acceso y selectores

- [ ] 1.1 Permitir `community_admin` en la ruta `/guard` y verificar el alcance por comunidad.
- [ ] 1.2 Selector de comunidad (solo org_admin) y selector de acceso, con la selección en la URL.
- [ ] 1.3 Estados vacíos: sin acceso, acceso inactivo, comunidad sin accesos.

## 2. Datos y API

- [ ] 2.1 Migración y esquema `guard_profiles` (RH, jefe, emergencia, auditoría).
- [ ] 2.2 Roster por acceso y fecha con los guardias asignados, activo, otro acceso y turno cerrado.
- [ ] 2.3 Detalle del guardia (perfil + turnos del día) con permisos por comunidad.
- [ ] 2.4 Edición del perfil por el guardia y por los administradores, con evento de auditoría.
- [ ] 2.5 Primer ingreso: pedir nombre y apellido y sugerir el resto del perfil.
- [ ] 2.6 Histórico de turnos con filtros de acceso, guardia, rango y estado.
- [ ] 2.7 Exportación CSV y PDF del histórico.

## 3. Interfaz

- [ ] 3.1 Reorganizar el panel del admin: selectores, «Turnos del día» y bitácora; sin pestañas; quitar «Turno actual» y «Guardias activos» solo para admin.
- [ ] 3.2 Roster con badge «Activo» animado (respeta `prefers-reduced-motion`), entrada, otro acceso y orden pedido.
- [ ] 3.3 Detalle del guardia en panel lateral/diálogo con todos los campos y `—` cuando falten.
- [ ] 3.4 Bitácora de hoy del acceso, incluyendo eventos de turno y reinicio a medianoche local.
- [ ] 3.5 Nueva sección «Turnos» en Análisis debajo de la bitácora, con filtros y exportación.
- [ ] 3.6 Mantener el panel propio del guardia (iniciar, cambiar, cerrar turno, editar perfil).

## 4. Pruebas y documentación

- [ ] 4.1 Integración: roster solo asignados, activo, otro acceso, sin turno y turno cerrado.
- [ ] 4.2 Integración: detalle, edición del perfil por guardia y admin, y permisos.
- [ ] 4.3 Integración: histórico con rango, turno que cruza medianoche, turno abierto y exportación.
- [ ] 4.4 E2E: community admin entra a `/guard`, elige acceso, ve roster, abre el detalle y consulta la bitácora del día.
- [ ] 4.5 E2E: primer ingreso del guardia pide nombre; el resto del perfil se completa después.
- [ ] 4.6 E2E: la sección Turnos de Análisis filtra y exporta.
- [ ] 4.7 Docs del centro de operación, del perfil y de la sección de turnos.
- [ ] 4.8 `tsc`, `eslint` y `openspec validate --strict`.
