# Tasks: Integrantes de la unidad por invitación

## 1. Esquema y migración

- [ ] 1.1 Crear `unit_members` (unidad, persona, rol `responsible|member`, estado,
      `invited_by_person_id`, `invitation_id`, `joined_at`, `revoked_at`).
- [ ] 1.2 Índice único parcial `(location_unit_id) WHERE role = 'responsible'`.
- [ ] 1.3 Agregar `invitations.kind ('admin'|'unit_member')` y
      `invitations.unit_member_role`, con índice único parcial de invitación `pending`
      por correo y unidad.
- [ ] 1.4 Hacer `accounts.password_hash` nullable y documentar el camino de ingreso.
- [ ] 1.5 Crear `login_tokens` (cuenta, hash, propósito, vencimiento, consumo,
      `device_key`) con índices por cuenta y vencimiento.
- [ ] 1.6 Poblar `unit_members` desde las membresías existentes: responsable = residente
      con `relationship = 'owner'`, o el más antiguo si no hay propietario.
- [ ] 1.7 Generar la migración, revisar el SQL y dejar notas de rollback en
      `docs/migrations/`.

## 2. Servicio de integrantes

- [ ] 2.1 Asignar responsable cuando se crea la primera membresía de la unidad
      (administrador o aceptación de invitación).
- [ ] 2.2 Listar integrantes de una unidad con nombre, correo, rol y estado.
- [ ] 2.3 Invitar: validar que quien invita es el responsable, normalizar el correo,
      deduplicar contra integrantes e invitaciones pendientes y aplicar el límite de 10.
- [ ] 2.4 Reenviar y revocar una invitación pendiente.
- [ ] 2.5 Aceptar invitación en una transacción: persona, cuenta sin contraseña,
      membresía, `location_residents` y `unit_members`.
- [ ] 2.6 Revocar integrante: estado `revoked`, evento auditado y política de pases
      pendientes.
- [ ] 2.7 Transferir el responsable con evento `unit.responsible_changed`.
- [ ] 2.8 Tests del servicio: escalada de rol, doble responsable, duplicados y revocación.

## 3. Correo transaccional (depende de `add-reliable-event-outbox`)

- [ ] 3.1 Definir la interfaz `EmailProvider` y un adaptador SMTP (`nodemailer`).
- [ ] 3.2 Publicar `email.requested` con `topic = 'email'` al crear la invitación y al
      emitir un enlace de ingreso.
- [ ] 3.3 Worker que consume el topic `email`, con reintentos y cola de fallidos.
- [ ] 3.4 Plantillas en español: invitación a la unidad y enlace de ingreso.
- [ ] 3.5 Transporte de desarrollo que escribe el correo en consola para poder probar sin
      SMTP.
- [ ] 3.6 Firma del enlace con `passWebUrl`/`dashboardUrl` configurados y respuesta
      `email_unavailable` cuando no hay transporte.

## 4. Ingreso sin contraseña

- [ ] 4.1 Emitir `login_tokens` de un solo uso con 15 minutos de vigencia y rate limit
      de 5 por correo por hora.
- [ ] 4.2 Consumir el token y devolver sesión (access + refresh) sin exigir contraseña.
- [ ] 4.3 Rechazar token vencido, consumido o de cuenta inactiva con código estable.
- [ ] 4.4 Vincular la sesión emitida al `device_key` del primer uso.
- [ ] 4.5 Permitir definir contraseña desde el perfil para quien la quiera.
- [ ] 4.6 Tests: vencimiento, reuso, rate limit y cuenta desactivada.

## 5. API

- [ ] 5.1 `GET /api/me/unit` con unidad, responsable e integrantes.
- [ ] 5.2 `GET/POST /api/me/unit/invitations` y
      `POST /api/me/unit/invitations/:id/resend|revoke`.
- [ ] 5.3 `DELETE /api/me/unit/members/:id`.
- [ ] 5.4 `POST /api/me/unit/responsible/transfer`.
- [ ] 5.5 `POST /api/auth/passwordless/request` y `POST /api/auth/passwordless/consume`.
- [ ] 5.6 Aplicar el alcance de unidad en pases y bitácora: el integrante solo opera
      sobre su unidad.
- [ ] 5.7 Eventos de auditoría de invitación, aceptación, revocación y transferencia.

## 6. Dashboard

- [ ] 6.1 "Mi unidad" en el modo residente: unidad, responsable e integrantes.
- [ ] 6.2 Diálogo de invitación con correo y ayuda contextual; mostrar el enlace cuando
      el correo no está disponible.
- [ ] 6.3 Lista de invitaciones pendientes con reenviar y revocar.
- [ ] 6.4 Revocar integrante y transferir responsable con confirmación explícita.
- [ ] 6.5 Página de aceptación simplificada: solo nombre, sin contraseña obligatoria.
- [ ] 6.6 Login con enlace al correo, incluido el camino sin contraseña.
- [ ] 6.7 Estados vacíos, de carga y de error.

## 7. Integración con pases y bitácora

- [ ] 7.1 Al crear un pase, guardar `authorized_by_person_id` y
      `authorized_by_delegation_id` (`unit_members.id`).
- [ ] 7.2 Mostrar integrante y responsable en el detalle del pase y en la bitácora.
- [ ] 7.3 Revocar los pases pendientes del integrante revocado según la política.
- [ ] 7.4 Rechazar la creación de pases para una unidad donde la persona no es integrante.

## 8. Verificación

- [ ] 8.1 Una unidad nueva queda con un solo responsable y el administrador no puede
      asignar un segundo.
- [ ] 8.2 El responsable invita por correo; el correo llega con el enlace y la aceptación
      crea la integrante sin contraseña.
- [ ] 8.3 La integrante entra con el enlace, ve la unidad y crea un pase que queda a su
      nombre en la bitácora.
- [ ] 8.4 Un integrante no puede invitar ni revocar; el responsable sí.
- [ ] 8.5 La revocación corta el acceso de inmediato y deja los pases usados en historial.
- [ ] 8.6 La transferencia deja un solo responsable y queda auditada.
- [ ] 8.7 `pnpm lint`, `tsc --noEmit` y `openspec validate add-delegated-subusers --strict`.
