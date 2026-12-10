# Proposal: Formulario de alta de usuario (admin)

## Why

El formulario "Nuevo Usuario" del dashboard no coincide con lo que el API acepta ni con lo
que el producto necesita:

- Pide nombre y apellido como obligatorios, aunque el servidor los deriva del correo
  (`users.service.ts`) y la invitación por correo debería alcanzar por sí sola.
- Pide la comunidad dos veces: un selector "Comunidad" y, debajo, una lista de casillas
  "Comunidades asignadas". Los dos controles alimentan el mismo `communityIds` del API, así
  que se lee como una asignación duplicada.
- Muestra "Unidad" para todos los roles, incluido guardia, que no vive en una unidad.
- El servidor exige comunidad a los roles operativos y comunidad más unidad a los ocupantes
  (`validateMembershipScope`), mientras el formulario no lo explica ni lo impide: un alta
  incompleta termina en un 400 que no se puede corregir desde ahí.

El resultado práctico es que hoy no se puede crear un guardia sólo con su correo, que es
justamente el caso que necesita `add-guard-onboarding` para que el guardia complete sus datos
al entrar por primera vez.

## What Changes

- **Nombre y apellido opcionales para cualquier rol**, con placeholder "Opcional" y la
  explicación en el "?" del campo. El correo alcanza: el servidor deriva el nombre y el
  guardia completa sus datos en la app.
- **Un solo control de comunidades**: lista de casillas sobre `communityIds`. Se elimina el
  selector único "Comunidad" y el bloque duplicado "Comunidades asignadas". Un guardia o un
  administrador pueden cubrir varias; un residente, una sola.
- **"Unidad" sólo para los roles que viven en una unidad** (`owner`, `tenant`, `resident`), y
  sólo cuando hay una comunidad elegida, porque la unidad pertenece a esa comunidad.
- **Validación alineada al servidor**: al menos una comunidad para `community_admin`,
  `operator`, `guard`, `owner`, `tenant` y `resident`; unidad obligatoria para los ocupantes;
  más de una comunidad en un ocupante es un error explicado, no un 400 del API.
- **Payload sin cadenas vacías**: `firstName` y `lastName` se omiten cuando están vacíos, porque
  el schema de alta exige `min(1)` cuando el campo llega.

## Non-goals

- No cambia el API: `createUser` ya acepta nombres ausentes y `communityIds[]`.
- No toca el diálogo "Agregar asignación" de la tabla, que agrega una membresía a un usuario
  que ya existe.
- No agrega pantalla de perfil para residentes sin nombre; hoy sólo el guardia la tiene.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `dashboard-admin`: el requisito "Create user" pasa a describir los campos reales del
  formulario (correo, nombre y apellido opcionales, comunidades múltiples, unidad por rol) y
  deja de prometer un campo de contraseña que el alta nunca pidió: la persona define su
  contraseña con el enlace de activación.

## Impact

- `apps/dashboard/src/components/admin/UsersTable.tsx`
- `openspec/specs/dashboard-admin/spec.md`, al archivar el change
- Habilita la verificación pendiente de `add-guard-onboarding`: un guardia creado sólo con
  correo llega a la app sin nombre y la app le pide completarlo.
