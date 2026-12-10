# Tasks

## 1. Formulario de alta

- [x] 1.1 Nombre y apellido opcionales para todos los roles: placeholder "Opcional" y la ayuda
      "Opcional: con el correo alcanza…" en el "?" del campo; se quitó la validación de nombre
      obligatorio.
- [x] 1.2 Un solo control de comunidades: lista de casillas sobre `communityIds`. Se eliminó el
      `Select` "Comunidad" y el bloque "Comunidades asignadas".
- [x] 1.3 "Unidad" se dibuja sólo para `owner`, `tenant` y `resident`, y sólo con una comunidad
      elegida; se quitó la opción "Sin unidad" porque el servidor exige unidad a esos roles.
- [x] 1.4 Validación alineada a `validateMembershipScope`: comunidad obligatoria para
      `community_admin`, `operator`, `guard`, `owner`, `tenant` y `resident`; unidad obligatoria
      para los ocupantes; más de una comunidad en un ocupante se explica en el formulario.
- [x] 1.5 Payload: `firstName` y `lastName` se omiten si están vacíos (el schema exige `min(1)`
      cuando el campo llega), `communityId` sale del primer elemento de `communityIds` y
      `locationUnitId` sólo se manda con una comunidad elegida.
- [x] 1.6 Cambiar de rol limpia la unidad y, al pasar a admin de organización, las comunidades.

## 2. Verificación

- [x] 2.1 `tsc -b` en `apps/dashboard`, ESLint y Prettier sin errores.
- [ ] 2.2 QA manual en el dashboard: alta de un guardia sólo con correo y una comunidad; alta de
      un residente con una comunidad y una unidad; intento de residente con dos comunidades y
      mensaje explicativo; ausencia del selector de unidad para guardia y administrador.
- [ ] 2.3 Con el guardia creado en 2.2, entrar en la app: debe pedir perfil antes de las
      pestañas y luego mostrar el nombre en el encabezado (cierra la tarea 6 de
      `add-guard-onboarding`).
