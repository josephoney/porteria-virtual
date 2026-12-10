# Tasks: onboarding del guardia

- [x] 1. Detectar nombre/apellido vacío al iniciar sesión en la app. El API lo marca
     con `user.nameMissing`, porque `user.name` cae al correo cuando falta el nombre.
- [x] 2. Pantalla o paso obligatorio para capturar nombre y apellido:
     `app/guard-profile.tsx`. Las pestañas redirigen ahí mientras `nameMissing` sea
     verdadero; desde ahí solo se sale guardando o cerrando sesión.
- [x] 3. Sugerir teléfono, RH, jefe y emergencia; permitir posponer: son campos
     opcionales del mismo formulario y "Guardar y continuar" avanza sin ellos.
- [x] 4. Guardar en `people`/`guard_profiles` y refrescar la sesión:
     `PATCH /api/communities/:communityId/guards/:personId/profile` es parcial y
     escribe nombre, apellido y teléfono en `people`; después
     `AuthContext.refreshSession()` vuelve a leer el nombre para el encabezado.
- [x] 5. Mantener la edición posterior desde el perfil y desde el admin: la hoja de
     cuenta del guardia abre "Mis datos" y el dashboard usa el mismo `PATCH`. El
     `PATCH` ya no borra los campos que no llegan.
- [ ] 6. E2E del primer ingreso y de la edición posterior. Pendiente: el repo tiene
     Playwright para el dashboard, no para la app Expo. Se cubre en el QA de
     dispositivo de `add-zima-app-shell` (tarea 7.9) hasta que exista ese arnés.
     Nota 2026-12-10: el flujo ahora es alcanzable — el change `fix-admin-user-create`
     deja crear un guardia sólo con correo y comunidad, y el API deriva el nombre del
     correo (`nameMissing` queda en true por el apellido vacío), así que la app debe
     llevar al perfil antes de las pestañas. Falta verificarlo en dispositivo.
- [x] 7. `tsc`, `eslint` y `openspec validate --strict`. `tsc` pasa en
     `@porteria/shared`, `@porteria/api` y `@porteria/zima-qr-access`; el paquete de
     la app no tiene script `eslint`.
