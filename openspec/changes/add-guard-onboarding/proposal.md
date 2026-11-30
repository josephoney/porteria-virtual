# Proposal: onboarding del guardia

## Why

La cuenta del guardia se crea con correo y contraseña, pero el perfil operativo
(nombre, teléfono, RH, jefe y emergencia) puede quedar incompleto. Hoy no hay un
primer ingreso que pida lo mínimo antes de operar.

## What Changes

- En el primer ingreso, si falta el nombre y apellido, se piden antes de operar.
- Se sugiere completar teléfono, RH, jefe y emergencia; el resto puede posponerse.
- El guardia puede completar o corregir el perfil después desde su sesión.
- El administrador puede completar los mismos datos desde la edición del usuario.

## Impact

- App móvil (login / primer ingreso).
- `people` y `guard_profiles`.
- Pruebas E2E del primer ingreso.
