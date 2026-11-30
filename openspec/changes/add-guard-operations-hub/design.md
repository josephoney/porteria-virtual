# Design: centro de operación del guardia

## Estructura propuesta

```
/guard  (vista según rol)
┌ Selectores: Comunidad (solo org_admin) · Acceso (admin de comunidad y org_admin)
├ Turnos del día (solo guardias asignados a ese acceso)
│   ● Activo  Nombre · entrada 06:58          <- badge breathing
│   ○         Nombre · sin turno hoy
│   ○         Nombre · en otro acceso
│   (clic en la fila -> detalle del guardia)
└ Bitácora de hoy   (ingresos, salidas, denegaciones y eventos de turno)
```

El **histórico de turnos** no vive aquí: va en **Análisis → Turnos**, debajo de
«Bitácora de ingresos», con filtros y exportación. La página del guardia no lleva
pestañas: es el roster y, debajo, la bitácora del día.

- **Guardia**: conserva su panel actual (datos, turno propio, bitácora de su acceso
  e histórico de sus turnos). No ve el roster de administración.
- **Admin**: ve el centro de operación; pierde las tarjetas «Turno actual» y
  «Guardias activos», que quedan reemplazadas por el roster.

## Selectores

- **Comunidad**: solo `org_admin` y plataforma; el `community_admin` la tiene fija.
- **Acceso**: obligatorio para el admin. Opciones: accesos activos de la comunidad.
  Se guarda en la URL (`?community=...&access=...`) para sobrevivir a un refresh.
- Sin acceso elegido: estado vacío con el selector y un texto que invita a elegir.
- Al cambiar de comunidad se limpia el acceso y se sugiere el primero activo.

## Turnos del día (roster)

El roster son **solo los guardias asignados** a ese acceso
(`memberships.default_access_point_id = acceso`, rol `guard`, activos). No existen
«relevos no asignados»: si un guardia trabaja en el acceso, está asignado a él.

Cada fila muestra:

- Nombre y apellido.
- **Activo** si tiene un segmento abierto en ese acceso ahora (badge breathing y
  hora de entrada); si el turno viene de ayer se muestra también la fecha.
- **En otro acceso** si su turno abierto está en un acceso distinto (cambio de
  acceso a mitad de turno).
- **Sin turno hoy** si está asignado y no tiene turno en el día local.
- Si el turno está cerrado, la hora de salida.

Orden: activos primero por hora de entrada descendente; luego inactivos por nombre.

El roster no expone RH ni contactos de emergencia: el detalle se pide aparte al
hacer clic.

## Detalle del guardia

Al hacer clic en la fila (activa o no) se abre un panel lateral/diálogo con:

- Nombre y apellido completos, cédula, teléfono, correo.
- RH, jefe (nombre y teléfono) y contacto de emergencia (nombre y teléfono).
- Puesto asignado y, si tiene turno, acceso, entrada, tiempo transcurrido y estado.
- Turnos de hoy de esa persona en el acceso.

Los campos sin dato muestran `—`. El detalle lo ven `org_admin`, `community_admin` y
el propio guardia (su perfil).

## Perfil del guardia

Nueva tabla `guard_profiles` (uno a uno con `people`):

| Columna | Tipo | Notas |
|---|---|---|
| `person_id` | uuid PK/FK people | cascada |
| `blood_type` | varchar(8) | RH+, RH−, etc. |
| `supervisor_name` | varchar(120) | jefe |
| `supervisor_phone` | varchar(30) | |
| `emergency_contact_name` | varchar(120) | |
| `emergency_contact_phone` | varchar(30) | |
| `updated_by_person_id` | uuid FK people | auditoría |
| `updated_at` | timestamptz | |

### Alta y edición

1. El guardia recibe una invitación y crea su cuenta con **correo y contraseña**;
   no se le exige nada más en ese momento.
2. En el **primer ingreso** se le pide **nombre y apellido** (obligatorio) y se le
   sugiere completar RH, teléfono, jefe y emergencia; puede posponerlo.
3. Una vez dentro, el guardia puede completar o corregir su perfil en cualquier
   momento desde su sesión.
4. El `community_admin` o el `org_admin` también pueden editar esos datos desde la
   edición del usuario.

## Endpoints

- `GET /api/communities/:communityId/access-points/:accessPointId/guard-roster?date=YYYY-MM-DD`
  → resumen del roster (sin datos sensibles).
- `GET /api/communities/:communityId/guards/:personId` → perfil + turnos del día.
- `PATCH /api/communities/:communityId/guards/:personId/profile` → editar perfil
  (guardia propio, admin de comunidad u org admin), con evento
  `guard_profile.updated` sin valores sensibles.
- `GET /api/guard/shifts?communityId&accessPointId&from&to&guardId&status` →
  histórico (sección Análisis).
- `GET /api/guard/shifts/export?format=csv|pdf&...` → exportación del histórico.

## Bitácora del día

- Toma el acceso seleccionado y el rango del día en la zona horaria de la
  comunidad: `00:00` a `23:59:59`.
- Incluye ingresos, salidas, denegaciones **y eventos de inicio/fin de turno**.
- Se reinicia a medianoche local; al cruzar el día, la vista vuelve a consultar
  (o al recuperar el foco).
- La bitácora general conserva el histórico completo.

## Histórico de turnos (Análisis)

- Nueva sección **Turnos** en Análisis, debajo de «Bitácora de ingresos».
- Visible para `org_admin` y `community_admin` (y plataforma por consistencia).
- Filtros: rango de fechas (por defecto últimos 7 días), guardia, acceso y estado
  (abierto, cerrado, cerrado por admin).
- Una fila por turno: guardia, acceso(s), entrada, salida, duración, estado, motivo
  y quién lo cerró.
- **Exportación** CSV y PDF.
- El turno se atribuye al **día de su entrada**; uno abierto a las 22:00 y cerrado a
  las 06:00 pertenece al día anterior.

## Casos y decisiones

| Caso | Comportamiento |
|---|---|
| Sin acceso elegido | Estado vacío con selector; no se consulta bitácora ni roster |
| Acceso inactivo | No se ofrece; si el seleccionado se desactiva, se limpia y avisa |
| Acceso sin guardias asignados | Roster vacío con mensaje y bitácora disponible |
| Guardia asignado, sin turno hoy | Fila inactiva «Sin turno hoy» |
| Guardia con turno en otro acceso | Fila inactiva aquí con «En otro acceso» |
| Varios turnos del mismo día | Se listan; el activo va primero |
| Turno que cruza medianoche | Pertenece al día de la entrada; sigue activo hoy |
| Cambio de acceso a mitad de turno | El turno conserva su acceso actual; el acceso anterior lo muestra «En otro acceso» |
| Turno cerrado por admin | Aparece en el histórico con motivo y autor |
| Guardia con perfil incompleto | Campos vacíos como `—`; aviso suave en el detalle |
| Primer ingreso sin nombre | Se pide nombre y apellido antes de operar; el resto es opcional |
| Guardia desactivado | No aparece en el roster; su histórico se conserva |
| Dos guardias en el mismo acceso | Ambos activos, como ya permite `guard-shifts` |
| Bitácora a las 23:59 y 00:01 | Cada movimiento cae en su día local |
| Cambio de zona horaria de la comunidad | El día se recalcula con la zona vigente |
| `community_admin` sin acceso a `/guard` | Se agrega el rol; su comunidad es fija |
| Animación con `prefers-reduced-motion` | El badge queda estático |
| Perfil sin permiso | 403; el guardia solo edita el suyo |

## Fuera de alcance

- El rol **operador** (central) queda apagado por ahora; no se incluye en selectores
  ni permisos.
- No hay programación de turnos futuros: el roster es del día y se basa en la
  asignación y en los turnos registrados.
