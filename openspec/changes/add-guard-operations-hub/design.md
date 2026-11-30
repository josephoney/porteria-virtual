# Design: centro de operación del guardia

## Estructura propuesta

```
/guard  (vista según rol)
┌ Selectores: Comunidad (solo org_admin) · Acceso (admin de comunidad y org_admin)
├ Turnos del día
│   ● Activo  Nombre · entrada 06:58 · asignado        <- badge breathing
│   ○         Nombre · sin turno hoy · asignado
│   ○         Nombre · relevo · entrada 14:02 · salida 22:10
│   (clic en la fila -> detalle del guardia)
└ Tabs
    ├ Bitácora de hoy   (ingresos y salidas del acceso, 00:00–23:59 local)
    └ Turnos            (histórico con rango, guardia y acceso)
```

- **Guardia**: conserva su panel actual (datos, turno propio, bitácora de su acceso
  e histórico). No ve el roster de administración.
- **Admin**: ve el centro de operación; pierde las tarjetas «Turno actual» y
  «Guardias activos», que quedan reemplazadas por el roster.

## Selectores

- **Comunidad**: solo `org_admin` y plataforma; el `community_admin` la tiene fija.
- **Acceso**: obligatorio para el admin. Opciones: accesos activos de la comunidad.
  Se guarda en la URL (`?community=...&access=...`) para sobrevivir a un refresh.
- Sin acceso elegido: estado vacío con el selector y un texto que invita a elegir.
- Al cambiar de comunidad se limpia el acceso y se sugiere el primero activo.

## Turnos del día (roster)

Universo de filas, por persona:

1. **Asignados**: `memberships` activas con rol `guard` y
   `default_access_point_id = acceso`.
2. **Trabajaron hoy**: `guard_shifts` (o segmentos) del día local que incluyen el
   acceso, aunque no estén asignados (relevo).

Cada fila muestra:

- Nombre y apellido.
- **Activo** si tiene un segmento abierto en ese acceso ahora (badge breathing y
  hora de entrada del segmento); si el turno viene de ayer, se muestra la fecha.
- Si está en turno en **otro** acceso: etiqueta «En otro acceso».
- Si está asignado pero sin turno hoy: «Sin turno hoy».
- Si es relevo (no asignado): etiqueta «Relevo».
- Orden: activos primero por hora de entrada descendente; luego inactivos por
  nombre.

El roster no expone RH ni contactos de emergencia: el detalle se pide aparte al
hacer clic.

## Detalle del guardia

Al hacer clic en la fila (activa o no) se abre un panel lateral/diálogo con:

- Nombre y apellido completos, cédula, teléfono, correo.
- RH, jefe (nombre y teléfono) y contacto de emergencia (nombre y teléfono).
- Puesto asignado y, si tiene turno, acceso, entrada, tiempo transcurrido y estado.
- Turnos de hoy de esa persona en el acceso.

Los campos sin dato muestran `—`. El detalle solo lo ven `org_admin` y
`community_admin` de la comunidad; el guardia puede ver el suyo desde su panel.

## Datos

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

- No se duplica por comunidad: son datos de la persona.
- La lectura y edición se autorizan por la membresía en la comunidad del acceso.

## Endpoints

- `GET /api/communities/:communityId/access-points/:accessPointId/guard-roster?date=YYYY-MM-DD`
  → resumen del roster (sin datos sensibles).
- `GET /api/communities/:communityId/guards/:personId` → perfil + turnos del día.
- `PATCH /api/communities/:communityId/guards/:personId/profile` → editar perfil
  (admin), con evento `guard_profile.updated` sin valores sensibles.
- `GET /api/guard/shifts?communityId&accessPointId&from&to&guardId&status` →
  histórico (extiende el actual con acceso, rango y estado).

## Bitácora del día

- Toma el acceso seleccionado y el rango del día en la zona horaria de la
  comunidad: `00:00` a `23:59:59`.
- Se reinicia a medianoche local; al cruzar el día, la vista vuelve a consultar
  (o al recuperar el foco).
- Incluye ingresos, salidas y denegaciones del acceso; los eventos de turno se
  consultan en la pestaña de turnos.
- La bitácora general conserva el histórico completo.

## Histórico de turnos

- Pestaña «Turnos» con rango de fechas (por defecto últimos 7 días), guardia,
  acceso y estado (abierto, cerrado, cerrado por admin).
- Una fila por turno: guardia, acceso principal o fragmentos, entrada, salida,
  duración, estado, motivo y quién lo cerró.
- El turno se atribuye al **día de su entrada**; un turno abierto a las 22:00 y
  cerrado a las 06:00 pertenece al día anterior.
- Los turnos abiertos aparecen como «En curso» y se pueden forzar desde el
  detalle (ya existe la acción de admin).

## Casos y decisiones

| Caso | Comportamiento |
|---|---|
| Sin acceso elegido | Estado vacío con selector; no se consulta bitácora ni roster |
| Acceso inactivo | No se ofrece; si el seleccionado se desactiva, se limpia y avisa |
| Acceso sin guardias | Roster vacío con mensaje y bitácora disponible |
| Guardia asignado, sin turno hoy | Fila inactiva «Sin turno hoy» |
| Guardia relevo (no asignado) | Fila con etiqueta «Relevo» |
| Guardia en turno en otro acceso | Fila inactiva aquí con «En otro acceso» |
| Varios turnos del mismo día | Se listan; el activo va primero |
| Turno que cruza medianoche | Pertenece al día de la entrada; sigue activo hoy |
| Cambio de acceso a mitad de turno | El turno conserva su acceso actual; el roster del acceso anterior lo muestra como «En otro acceso» |
| Turno cerrado por admin | Aparece en el histórico con motivo y autor |
| Guardia con perfil incompleto | Campos vacíos como `—`; aviso suave en el detalle |
| Guardia desactivado | No aparece en el roster; su histórico se conserva |
| Dos guardias en el mismo acceso | Ambos activos, como ya permite `guard-shifts` |
| Bitácora a las 23:59 y 00:01 | Cada movimiento cae en su día local |
| Cambio de zona horaria de la comunidad | El día se recalcula con la zona vigente |
| `community_admin` sin acceso a `/guard` | Se agrega el rol; su comunidad es fija |
| Animación con `prefers-reduced-motion` | El badge queda estático |
| Perfil sin permiso | 403; el guardia solo ve el suyo |

## Preguntas abiertas

1. ¿Quién **edita** RH, jefe y emergencia: solo el admin de la comunidad, el
   propio guardia, o ambos?
2. ¿Los **relevos** no asignados deben aparecer en «Turnos del día»?
3. ¿La bitácora del día debe incluir los **eventos de inicio/fin de turno** o solo
   ingresos, salidas y denegaciones?
4. ¿El histórico de turnos necesita **exportación** (CSV/PDF)?
5. ¿El `operator` también puede ver el roster y el perfil, o solo los admins?
6. ¿El perfil se captura en el **alta del guardia** o en una pantalla aparte?
