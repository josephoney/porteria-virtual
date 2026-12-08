# Tasks: Notificaciones en la app Zima QR Access

## 1. Registro del dispositivo (depende de `add-notification-service`)

- [ ] 1.1 Instalar `expo-notifications` y declarar el plugin en `app.json` con el
      project id de Expo.
- [ ] 1.2 Pedir permiso en el primer ingreso del residente y guardar la decisión para no
      volver a preguntar en cada arranque.
- [ ] 1.3 Obtener el Expo Push Token y registrarlo en `POST /api/me/push-devices` con
      `platform = 'expo'`.
- [ ] 1.4 Detectar la rotación del token y registrar el nuevo, desactivando el anterior.
- [ ] 1.5 Dar de baja el dispositivo en `DELETE /api/me/push-devices/:id` al cerrar
      sesión.
- [ ] 1.6 Funcionar sin permiso: sin token, la app sigue mostrando la lista in-app.

## 2. Lista de notificaciones

- [ ] 2.1 Cliente `GET /api/me/notifications` con paginación por cursor.
- [ ] 2.2 Pantalla agrupada por día, con no leídas destacadas y texto legible para
      personas mayores (16 px mínimo).
- [ ] 2.3 Marcar como leída al abrir el detalle y acción "marcar todas como leídas".
- [ ] 2.4 Actualización en tiempo real por Socket.io cuando la app está en primer plano.
- [ ] 2.5 Estados vacío, de carga y de error con reintento.

## 3. Badge y encabezado

- [ ] 3.1 Campana con badge de no leídas en el encabezado definido por
      `add-zima-app-shell`.
- [ ] 3.2 Actualizar el badge al leer, al llegar una notificación y al volver del
      segundo plano.
- [ ] 3.3 Ocultar la campana para el modo guardia: sus alertas viven en la pestaña
      Turno.

## 4. Deep links

- [ ] 4.1 Esquema de enlace `zima://pass/:id` y `zima://turno` declarado en `app.json`.
- [ ] 4.2 Al tocar una notificación de ingreso, salida o rechazo, abrir el pase.
- [ ] 4.3 Al tocar una alerta de salida faltante, abrir el pase en la sección de alerta.
- [ ] 4.4 Al tocar una alerta de turno, abrir la pestaña Turno del guardia.
- [ ] 4.5 Si el enlace llega sin sesión, guardar el destino y abrirlo después del login.

## 5. Preferencias

- [ ] 5.1 Interruptor de push por tipo crítico (ingreso, salida, salida faltante) en la
      pantalla de notificaciones.
- [ ] 5.2 Guardar en `PATCH /api/me/notification-preferences`.
- [ ] 5.3 Indicar que el horario de silencio se configura en el dashboard, sin duplicar
      esa pantalla en la app.

## 6. Verificación

- [ ] 6.1 Con permiso concedido, el token queda registrado y una notificación de prueba
      llega al dispositivo.
- [ ] 6.2 Un ingreso confirmado por el guardia genera la notificación y abre el pase.
- [ ] 6.3 Una salida faltante notifica al residente y el badge aumenta.
- [ ] 6.4 Marcar como leída baja el badge y persiste tras reiniciar la app.
- [ ] 6.5 Cerrar sesión da de baja el dispositivo y deja de recibir push.
- [ ] 6.6 `tsc --noEmit`, `pnpm lint` y `openspec validate add-zima-app-notifications --strict`.
