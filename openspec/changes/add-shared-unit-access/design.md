# Design: acceso a unidades de uso común

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Alcance | La rama del padre por defecto, ajustable con reglas `allow`/`deny` por nodo |
| Quién autoriza | Cualquier miembro activo cuya unidad esté dentro del alcance |
| Forma de acceso | Pase temporal al destino común (mismo ciclo de vida que un pase normal) |
| Restringir | Solo la administración: bloquea una membresía o una rama, opcionalmente por rol |

## Modelo de datos

```
location_units
  + usage_kind             'private' | 'shared'   (default 'private')
  + shared_capacity        int null               (aforo informativo, opcional)

shared_unit_scopes
  id
  shared_unit_id  → location_units     (la unidad común)
  node_id         → location_units     (rama incluida o excluida)
  effect          'allow' | 'deny'
  created_by, created_at

shared_access_restrictions
  id
  target_kind     'membership' | 'node'
  target_id       (membership o nodo)
  role_filter     text null            (p. ej. solo 'owner')
  reason          text                 (obligatorio)
  expires_at      timestamptz null
  status          'active' | 'revoked'
  created_by, created_at, revoked_by, revoked_at
```

- `usage_kind` solo puede ser `shared` en un **nodo terminal** (sin hijos), sea o no la
  hoja de la rama. Así una piscina de nivel 2 en una estructura de 3 niveles puede
  ser zona común.
- Una unidad común **no** admite residentes, invitaciones de vivienda ni
  asignación de membresías.
- `shared_unit_scopes` y `shared_access_restrictions` son por unidad común; las
  restricciones de tipo `node` aplican a todas las unidades comunes alcanzadas
  por ese nodo.

## Alcance efectivo

Dado un miembro con unidad `U` y una unidad común `S`:

```
reglas = scopes de S

si hay reglas allow:
    enAlcance = alguna allow cubre U        (U desciende de node_id)
sino:
    enAlcance = U desciende del padre de S  (alcance por defecto)

si alguna deny cubre U: enAlcance = false
```

- `deny` siempre gana sobre `allow` y sobre el valor por defecto.
- Si hay reglas `allow`, reemplazan el alcance por defecto (lista explícita).
- Un miembro sin unidad asignada nunca está en alcance; la administración sí
  puede emitir (override auditado).

## Autorización

`POST /api/passes` con destino `S`:

1. `S.usage_kind = 'shared'` y `S.status = 'active'`, si no → `409`.
2. El emisor es miembro activo (ya existe).
3. ¿Está en el alcance efectivo? Si no → `403 shared_destination_out_of_scope`.
4. ¿Hay una restricción activa que lo cubra? Si sí → `403 shared_access_restricted`
   con `reason` y `expiresAt`.
5. Se crea el pase como cualquier otro; el destino queda registrado y el guardia
   lo valida sin cambios.

`community_admin` y `org_admin` pueden emitir aunque no estén en alcance; el
evento registra `override: true`. El administrador de plataforma sigue en modo
lectura y recibe `403`.

## Restricciones

- Crear: `POST /api/shared-units/:id/restrictions` con `targetKind`, `targetId`,
  `roleFilter?`, `reason`, `expiresAt?`.
- Revocar: `DELETE /api/shared-units/:id/restrictions/:restrictionId`.
- Coincidencia: `membership` compara con la membresía del emisor; `node` compara
  si la unidad del emisor desciende del nodo. `role_filter` exige además que el
  rol del emisor coincida.
- Varias restricciones activas: bloquea la primera coincidencia; el motivo que se
  muestra es el de mayor prioridad (la más específica: membresía > nodo).
- Una restricción vencida no aplica, pero queda en el historial.
- Solo `community_admin` y `org_admin` las gestionan.

## Cambios de alcance y pases vigentes

- Un cambio de alcance o una restricción nueva **no** invalida pases ya emitidos:
  aplican a pases nuevos. Revocar un pase sigue siendo una acción aparte.
- Archivar una unidad común impide pases nuevos; los vigentes se pueden revocar.

## API (borrador)

```
PATCH  /api/location-units/:id           { usageKind: 'shared' | 'private', sharedCapacity? }
GET    /api/shared-units/:id/scope
PUT    /api/shared-units/:id/scope       { rules: [{ nodeId, effect }] }
GET    /api/shared-units/:id/restrictions
POST   /api/shared-units/:id/restrictions
DELETE /api/shared-units/:id/restrictions/:restrictionId
GET    /api/passes/destinations          → incluye zonas comunes en alcance con `usageKind`
```

## Dashboard

- Diálogo del esquema: casilla **"Uso común"** visible solo en nodos sin hijos; al marcarla
  se ocultan las acciones de residentes e invitaciones.
- Esquema: distintivo **"Común"** en la fila, con color propio.
- Panel de la unidad común: alcance (lista de ramas con allow/deny) y
  restricciones (crear/revocar con motivo y vigencia).
- Formulario de pase del residente: sección "Zonas comunes"; si está restringido,
  la opción aparece deshabilitada con el motivo.

## Eventos

`location_unit.shared_marked`, `location_unit.shared_unmarked`,
`shared_scope.updated`, `shared_access.restriction_created`,
`shared_access.restriction_revoked`, `pass.issued` con `shared: true`.

## Casos borde

| Caso | Comportamiento |
|---|---|
| Marcar como común un nodo con hijos | `400`, solo nodos terminales |
| Agregar un hijo a una zona común | `400 shared_unit_cannot_have_children`; primero se marca privada |
| Marcar como común una unidad con residentes | `409`, primero hay que desvincularlos |
| Cambiar a privada con pases vigentes | Permitido; los pases siguen válidos |
| Unidad común archivada | Sin pases nuevos; revocación disponible |
| Dos restricciones solapadas | Bloquea la más específica; se informa su motivo |
| Aforo superado | Solo advertencia; no bloquea (no hay reservas) |
| Miembro sin unidad | Fuera de alcance; solo administración |
| Plataforma | Lectura; no emite ni gestiona |

## Non-goals

Reservas horarias, cobros, aforo bloqueante, cambios en el escaneo del guardia.
