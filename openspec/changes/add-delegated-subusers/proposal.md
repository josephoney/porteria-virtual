# Proposal: Integrantes de la unidad por invitación

## Why

Una unidad suele tener más de una persona que autoriza visitas: el cónyuge, un hijo, el
arrendatario o el personal de confianza. Hoy la plataforma solo conoce la membresía que
crea el administrador y no tiene forma de que el residente sume a esas personas; la
alternativa real es compartir la contraseña de la cuenta principal, que rompe la
trazabilidad y no se puede revocar por persona.

Se necesita un modelo simple: **un responsable por unidad** que invita por correo a las
personas que viven o trabajan en ella. Quien acepta entra con su correo —sin crear una
cuenta completa— y comparte la información y las autorizaciones de la unidad.

## What Changes

- **Responsable único por unidad.** Cada unidad tiene exactamente un residente
  responsable. Se asigna al crear la primera membresía, se puede transferir y queda
  auditado.
- **Invitación por correo.** El responsable invita por correo a un integrante de su
  unidad, con vigencia, reenvío y revocación. La invitación no se puede duplicar.
- **Aceptación sin cuenta completa.** Quien acepta solo confirma su nombre: la plataforma
  crea persona, cuenta sin contraseña, membresía, registro de residente e integrante de
  la unidad en una transacción.
- **Ingreso con el correo.** El integrante entra con un enlace de un solo uso enviado a su
  correo, vinculado al dispositivo. Definir contraseña queda como opción, no como
  requisito.
- **Información compartida.** Todos los integrantes ven la unidad, sus pases activos y su
  historial de accesos, y pueden autorizar visitas.
- **Trazabilidad.** Cada pase registra qué integrante lo autorizó y la bitácora muestra
  integrante y responsable.
- **Revocación inmediata.** El responsable o el administrador revoca a un integrante; los
  pases usados quedan en el historial y los pendientes se revocan según la política.
- **Correo transaccional.** Adaptador de correo (SMTP) alimentado por la outbox, con
  plantillas de invitación e ingreso y reintentos.
- **Non-goals:** no cambia la jerarquía administrativa, no reemplaza las invitaciones que
  hace el administrador, no agrega permisos granulares por integrante y no cubre
  invitaciones por SMS ni WhatsApp.

## Capabilities

### New Capabilities

- `unit-members`: responsable único, invitación, aceptación, ingreso sin contraseña,
  información compartida, revocación, transferencia y trazabilidad.
- `email-delivery`: correo transaccional por outbox, plantillas y manejo de fallos.

### Modified Capabilities

- `membership-rbac`: alcance del integrante dentro de la unidad.
- `user-management`: API de integrantes, invitaciones y responsable de la unidad.

## Impact

- **DB**: `unit_members`; `invitations.kind`/`unit_member_role`/`invited_by_person_id`
  reutilizado; `accounts.password_hash` nullable; `login_tokens`; migración con backfill
  del responsable por unidad.
- **API**: `/api/me/unit`, `/api/me/unit/invitations`, `/api/me/unit/members`,
  `/api/me/unit/responsible/transfer`, `/api/auth/passwordless/*`, worker de correo.
- **Shared**: DTOs de integrante, invitación de unidad y enlace de ingreso.
- **Dashboard**: "Mi unidad" en el modo residente (invitar, reenviar, revocar,
  transferir) y aceptación de invitación simplificada.
- **App**: la pantalla "Mi unidad" y el selector de autorizador viven en
  `add-zima-app-shell` y `add-zima-app-notifications`; este change deja el API listo.
- **Depende de**: `separate-people-and-accounts`, `extend-admin-hierarchy` y
  `add-reliable-event-outbox` (para el correo).
- **Prioridad:** P1. Es la base del autorizador delegado y de las notificaciones por
  correo.
