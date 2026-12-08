## Context

`memberships` ya vincula persona, organización, comunidad y unidad hoja con un rol
(`owner`, `tenant`, `resident`, …). `invitations` ya invita por correo con token hasheado,
vigencia y aceptación, pero solo lo usa el administrador y la aceptación exige crear una
cuenta con contraseña. `access_passes` ya guarda `authorized_by_person_id` y
`authorized_by_delegation_id` (nullable y sin FK, según `database-schema`). No existe
transporte de correo ni ingreso sin contraseña.

## Goals / Non-Goals

**Goals:**

- Un responsable por unidad, transferible y auditado.
- Invitación por correo desde el responsable, sin pasar por el administrador.
- Aceptación de dos campos y sesión sin contraseña.
- Información de la unidad compartida entre integrantes.
- Trazabilidad individual de quién autorizó cada pase.
- Revocación inmediata.

**Non-Goals:**

- Permisos granulares por integrante.
- Invitaciones por SMS o WhatsApp.
- Cambiar la jerarquía administrativa ni las invitaciones que hace el administrador.
- Resolver el QR o los turnos: este change solo alimenta el autorizador.

## Decisions

### 1. La delegación es la integrante de la unidad, no un subusuario aparte

**Decisión:** `unit_members(location_unit_id, person_id, role, status, invited_by_person_id,
invitation_id, joined_at, revoked_at)` con `role in ('responsible','member')` y un índice
único parcial `(location_unit_id) WHERE role = 'responsible'`.

**Alternativas:** las tres tablas `subuser_delegations` + `subuser_permissions` +
`subuser_locations` de la versión anterior de esta propuesta. Se descartan: modelan una
matriz de permisos que el público objetivo no va a configurar y duplican en una tabla
propia una relación que la membresía ya expresa.

### 2. Sin permisos granulares

**Decisión:** integrante = ver la unidad, crear y autorizar pases de su unidad y ver el
historial de su unidad. Responsable = lo anterior más invitar, revocar y transferir. Nada
más.

**Alternativas:** switches por permiso (`authorize_visitors`, `view_history`, …). Se
descartan: cada permiso extra es una pantalla más y una decisión más para una persona
mayor que solo quiere que su hijo pueda autorizar una visita.

### 3. Reutilizar `invitations` en lugar de una tabla nueva

**Decisión:** `invitations` gana `kind ('admin'|'unit_member')` y
`unit_member_role ('responsible'|'member')`, y `invited_by_person_id` admite al
responsable. Un índice único parcial impide dos invitaciones `pending` para el mismo
correo y la misma unidad.

**Motivo:** la tabla ya resuelve token hasheado, vigencia, revocación y aceptación; solo
le falta quién puede emitirla y qué crea al aceptar.

### 4. Cuenta sin contraseña

**Decisión:** `accounts.password_hash` pasa a `NULL`-able. `activated_at` marca la primera
aceptación. Un integrante sin contraseña solo puede entrar por enlace; puede definir una
desde su perfil y entonces también entra con email y contraseña.

**Alternativas:** contraseña temporal obligatoria al aceptar. Se descarta: es justo la
"cuenta completa" que se quiere evitar.

### 5. Ingreso por enlace de un solo uso

**Decisión:** `login_tokens(id, account_id, token_hash, purpose, expires_at,
consumed_at, device_key, created_at)`. Vigencia de 15 minutos, un solo uso, máximo 5
emisiones por correo por hora. El token viaja solo por correo; nunca se muestra en
pantalla ni se registra en logs. Mismo patrón que `password_reset_tokens`.

**Alternativas:** código de 6 dígitos. Se descarta en esta fase: el enlace ya tiene el
token y evita el paso de transcribir; el código queda como extensión si el correo se abre
en otro dispositivo.

### 6. Correo transaccional por outbox

**Decisión:** el API publica `email.requested` en `outbox_events` con `topic = 'email'`.
Un worker lo consume y llama a `EmailProvider` (SMTP con `nodemailer`). Plantillas en
español para invitación y enlace de ingreso. Sin SMTP configurado, la invitación se crea,
la respuesta incluye `email_unavailable` y la interfaz muestra el enlace para compartir a
mano: el flujo nunca queda bloqueado por el correo.

**Alternativas:** enviar dentro del request HTTP. Se descarta: un SMTP lento bloquea la
petición y un fallo pierde la invitación, que ya está creada en base.

### 7. Trazabilidad sin migrar el pase

**Decisión:** `authorized_by_person_id` es el integrante que crea el pase y
`authorized_by_delegation_id` guarda su `unit_members.id`. Se mantiene sin FK, como
declara `database-schema`, y la integridad la valida el servicio. La bitácora agrega el
nombre del integrante y el del responsable de la unidad.

**Motivo:** el pase ya tiene las columnas; no hace falta otra migración de datos históricos.

### 8. Transferencia del responsable

**Decisión:** `POST /api/me/unit/responsible/transfer` en una transacción: el responsable
actual pasa a `member` y el destino a `responsible`, con evento `unit.responsible_changed`.
Solo el responsable actual o el administrador pueden ejecutarlo.

## Modelo de datos

```mermaid
erDiagram
  LOCATION_UNIT ||--o{ UNIT_MEMBER : tiene
  PERSON ||--o{ UNIT_MEMBER : integra
  INVITATION ||--o| UNIT_MEMBER : origina
  UNIT_MEMBER ||--o{ ACCESS_PASS : autoriza
  ACCOUNT ||--o{ LOGIN_TOKEN : emite

  UNIT_MEMBER {
    uuid id PK
    uuid location_unit_id FK
    uuid person_id FK
    varchar role
    varchar status
    uuid invited_by_person_id FK
    uuid invitation_id FK
    timestamp joined_at
    timestamp revoked_at
  }
  LOGIN_TOKEN {
    uuid id PK
    uuid account_id FK
    varchar token_hash
    varchar purpose
    timestamp expires_at
    timestamp consumed_at
    varchar device_key
  }
```

## Risks / Trade-offs

- **[Riesgo] Correo no configurado o en spam** → Mitigación: el enlace se puede copiar
  desde el dashboard y el worker reintenta; el estado de la invitación es visible.
- **[Riesgo] Enlace reenviado** → Mitigación: un solo uso, vencimiento corto y `device_key`
  en la sesión emitida.
- **[Riesgo] Backfill del responsable** → Mitigación: se toma el residente con
  `relationship = 'owner'` y, si no hay, el más antiguo; queda en las notas de migración.
- **[Trade-off] Sin permisos** → un integrante ve todo lo de la unidad; se acepta porque
  el responsable puede revocarlo en cualquier momento y la bitácora lo identifica.
- **[Riesgo] `password_hash` nullable** → Mitigación: todos los caminos de login exigen
  hash o `login_tokens`; un test cubre la cuenta sin contraseña.

## Open Questions

- Límite de integrantes por unidad: propuesta 10, alineado con el máximo de acompañantes
  por pase.
- ¿Un integrante puede ser responsable de una segunda unidad? Propuesta: no en esta
  fase; el cambio de contexto muestra la unidad donde es integrante.
