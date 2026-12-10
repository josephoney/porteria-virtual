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
      para los ocupantes; más de una comunidad en un ocupante se explica en el formulario, debajo
      de la lista de comunidades (la unidad no se dibuja en ese caso, así que el aviso necesita
      un sitio propio).
- [x] 1.5 Payload: `firstName` y `lastName` se omiten si están vacíos (el schema exige `min(1)`
      cuando el campo llega), `communityId` sale del primer elemento de `communityIds` y
      `locationUnitId` sólo se manda con una comunidad elegida.
- [x] 1.6 Cambiar de rol limpia la unidad y, al pasar a admin de organización, las comunidades.

## 2. Verificación

- [x] 2.1 `tsc -b` en `apps/dashboard`, ESLint y Prettier sin errores.
- [x] 2.2 QA en el dashboard, en navegador real (Chromium headless contra el dev server, con
      sesión `admin@porteria.local`, 2026-12-10): guardia sólo con correo y Torre Norte → cuenta
      creada, membresía `guard` sin unidad; residente con Torre Norte y A-101 → membresía
      `resident` con `locationUnitId`; residente con dos comunidades → «Un residente pertenece a
      una sola comunidad: elige una para asignarle unidad.» y no se envía; residente con una
      comunidad y sin unidad → «Elige la unidad donde vive.»; guardia y admin de comunidad no
      ven el selector de unidad y el guardia sin comunidad recibe «Elige al menos una comunidad
      para este rol.». Las dos cuentas de prueba se borraron al terminar (DELETE 204).
- [ ] 2.3 Desde el dashboard, crear un guardia sólo con correo (como en 2.2), activar la cuenta con
      el enlace que muestra el diálogo y entrar con ella en la app: debe pedir perfil antes de las
      pestañas y luego mostrar el nombre en el encabezado (cierra la tarea 6 de
      `add-guard-onboarding`). El alta no se hace nunca desde la app: `POST /api/users` sólo
      admite `org_admin` y `community_admin`.
