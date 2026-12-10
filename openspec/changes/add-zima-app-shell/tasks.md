# Tasks: Navegación por pestañas y usabilidad de Zima QR Access

## 1. Armazón y navegación

- [x] 1.1 Crear `app/(tabs)/_layout.tsx` con `Tabs` de `expo-router`, ícono y etiqueta por
      pestaña, y `href: null` para las rutas que no aplican al rol.
- [x] 1.2 Cambiar `homeForRole` a `/inicio` y ajustar `modeForRole` y sus usos en
      `AuthContext`, login y selección de contexto.
- [x] 1.3 Dejar `app/home.tsx` y `app/scan.tsx` como redirecciones a `/inicio` para no
      romper enlaces ni el historial de navegación guardado.
- [x] 1.4 Registrar `create` y `pass/[id]` en el `Stack` raíz, fuera del grupo de
      pestañas. `notifications` se registra cuando `add-zima-app-notifications` crea la
      ruta: hoy no existe y registrarla rompe el `Stack`.
- [x] 1.5 Extraer el contenido de `home.tsx` a `src/screens/resident-*.tsx` y el de
      `scan.tsx` a `src/screens/guard-*.tsx`, sin cambiar la lógica de datos.
- [x] 1.6 Verificar que la barra inferior respeta el área segura y no tapa contenido en
      pantallas con gesto de navegación.

## 2. Encabezado y cuenta

- [x] 2.1 Crear `src/components/app-header.tsx`: marca compacta, título, línea
      `comunidad · unidad`, espacio para la campana e inicial de la persona.
- [x] 2.2 Hoja de cuenta con correo, contexto activo, explicación de que cambiar de
      unidad o de rol exige cerrar sesión, "Cerrar sesión" con confirmación y versión de
      la app. No enlaza a `/context`: esa pantalla necesita el token que emite el login.
- [x] 2.3 Quitar los botones "Cerrar sesión" del final de las pantallas de inicio.
- [x] 2.4 Encabezado del residente sin unidad asignada: mostrar el aviso en Inicio, no un
      contexto vacío.

## 3. Modo guardia

- [x] 3.1 `inicio` del guardia: pantalla informativa, sin acciones. Saludo con el nombre
      ("¡Bienvenido, <nombre>!"), estado del turno (abierto o cerrado, inicio y duración),
      comunidad, puerta asignada con tipo y sentido, y rol. Sin escanear ni iniciar turno:
      esos botones solo llevaban a otra pestaña a repetir el mismo toque.
- [x] 3.2 `turno`: iniciar turno con selector de punto de acceso —la puerta asignada va
      preseleccionada y el botón nombra la puerta elegida ("Iniciar turno en <puerta>")—,
      cambiar de punto y cerrar turno con confirmación que nombra la acción. Con turno
      abierto los únicos botones son "Cambiar de acceso" y "Cerrar turno". Sin botón de
      escaneo: escanear es de la pestaña Accesos y repetirlo aquí duplicaba la acción. Sin
      "Actualizar": el foco de la pestaña ya recarga.
- [x] 3.3 `turno`: historial de turnos del guardia, movido desde "Mis turnos".
- [x] 3.4 `accesos`: "Escanear QR", verificación por cédula y actividad del turno en curso.
      La actividad se refresca sola y en silencio si ya hay lista, así que la pestaña no
      lleva botón "Actualizar".
- [x] 3.5 `accesos` sin turno abierto: explicar que primero hay que iniciar turno y ofrecer
      "Ir a Turno" en lugar de un escáner deshabilitado sin motivo.
- [x] 3.6 `comunicacion`: estado futuro explícito y botón de pánico deshabilitado con la
      explicación de cuándo estará disponible.
- [x] 3.7 Mantener el refresco del turno y de la actividad al volver a una pestaña con
      `useFocusEffect`.
- [x] 3.8 La actividad del turno se actualiza al instante, igual que la bitácora del panel
      del admin: `src/hooks/use-bitacora-stream.ts` lee `/api/bitacora/stream` con
      `expo/fetch` (React Native no tiene `EventSource`), recarga en cuanto llega un
      movimiento y agrupa las ráfagas en una sola petición. El socket vive solo con la
      pestaña visible, se reconecta solo, renueva la sesión si el stream responde 401 y el
      sondeo de 30 s queda como respaldo.

## 4. Modo residente

- [x] 4.1 `inicio` del residente: saludo, unidad, pases activos y acción principal "Crear
      pase"; sin formularios en la portada.
- [x] 4.2 `unidad`: unidad, comunidad y responsable desde la sesión.
- [x] 4.3 `unidad`: lista de integrantes e invitación cuando exista el API de
      `add-delegated-subusers`; hasta entonces, aviso de que la invitación estará
      disponible.
- [x] 4.4 `accesos`: pases activos, historial con filtros y botón de crear pase, reusando
      la lógica de `history.tsx`.
- [x] 4.5 Estado vacío del residente sin pases, con el único botón "Crear pase": arriba no
      se repite el mismo botón.
- [x] 4.6 Al crear un pase, volver a Accesos y no a la portada, con el pase nuevo visible.
- [x] 4.7 Pase del residente sin QR: el QR es del invitado. Se quitan el temporizador de
      24 s, la llamada a `/api/passes/:id/qr` y el bloque "Muestra este QR al guardia".
- [x] 4.8 Compartir toma `shareUrl` del detalle: un pase ya creado no pide regenerar el
      link, así que el link que tiene el invitado sigue sirviendo.
- [x] 4.9 Un solo botón "Compartir QR" con glifo de QR; sin "Copiar link" (la hoja del
      sistema ya copia).
- [x] 4.10 Mensaje compartido con quién autoriza, a quién y adónde: "<residente> autoriza a
      <visitante> a ingresar a <destino>". El `locationPath` se lee sin separadores.
- [x] 4.11 Links nuevos cortos: `randomLinkToken()` (base64url de 12 bytes, 16 caracteres)
      en lugar de hex de 32 bytes; los links viejos siguen funcionando por hash.

## 5. Formulario de pase progresivo

- [x] 5.1 Reordenar `create.tsx`: Visitante, Vigencia y Resumen siempre visibles.
- [x] 5.2 Mover acompañantes, vehículo, restricción de horario, usos y PIN a
      `CollapsibleSection` "Opciones avanzadas", cerrada por defecto.
- [x] 5.3 Mostrar en el encabezado del bloque cerrado un resumen de lo configurado
      ("Vehículo ABC123 · 2 usos · PIN activo").
- [x] 5.4 Mantener los errores de validación visibles fuera del bloque cerrado y abrir el
      bloque cuando el error pertenece a un campo oculto.
- [x] 5.5 Conservar "Crear y compartir" alcanzable sin cerrar el teclado.
- [x] 5.6 Quitar los placeholders que repetían la etiqueta en `create.tsx` (Nombre,
      Apellido y Documento, también en cada acompañante) y el título "Nuevo pase" del
      cuerpo, que ya lo pone el encabezado del `Stack`.
- [x] 5.7 Pasar las explicaciones fijas del formulario a `HelpHint`/`HelpTitle`
      (`src/components/help-hint.tsx`): introducción, acompañantes, días permitidos, usos y
      PIN. Los errores y el resumen siguen visibles.
- [x] 5.8 `guard-profile.tsx`: el título y la tarjeta Emergencias llevan su ayuda en el
      ícono; "Opcional" queda en el título de la tarjeta y Nombre/Apellido ya no repiten su
      etiqueta en el placeholder.
- [x] 5.9 Ayuda compacta: `HelpHint` acepta `compact` y abre una ventana chica sin botón que
      se cierra al tocar fuera (o con el botón de atrás); se usa en las ayudas dentro de
      Opciones avanzadas.
- [x] 5.10 Pasar a esa ayuda las explicaciones fijas de los `ToggleRow` ("Sólo entrada",
      "Restringir horario") y agregar la de Vehículo; los avisos que dependen del estado
      (entrada inmediata, errores) siguen visibles.
- [x] 5.11 Desplegable evidente: el glifo suelto pasa a un botón redondo de 32 dp con borde
      que se rellena en color primario, y la sección abierta se enmarca en color primario con
      el fondo teñido.

## 6. Accesibilidad para personas mayores

- [x] 6.1 Agregar a `src/theme.ts` el token `touchTarget = 48` y los tamaños mínimos de
      texto.
- [x] 6.2 Aplicar el mínimo de 48 dp a botones, chips de días, radios de punto de acceso y
      pestañas.
- [x] 6.3 Agregar `accessibilityRole`, `accessibilityLabel` y `accessibilityState` a
      pestañas, chips y botones de decisión.
- [x] 6.4 Anunciar con `AccessibilityInfo.announceForAccessibility` el resultado del
      escaneo y el aviso de ingreso registrado.
- [x] 6.5 Revisar contraste de `textMuted` sobre `surface` y `background` y ajustar el tono
      si no alcanza AA.
- [x] 6.6 Unificar las confirmaciones destructivas: verbo en el botón y "Cancelar" como
      salida.
- [x] 6.7 El ícono de ayuda mide 28 dp con `hitSlop` de 12 (52 dp de área táctil), tiene
      `accessibilityRole="button"`, nombre accesible "Ayuda: <título>" y abre un globo
      anclado al ícono con el título y el texto, sin botón, que se cierra al tocar fuera o
      con el botón de atrás.

## 7. Verificación

Verificado por el usuario en dispositivo el 2026-12-08 (7.1 a 7.8, 7.10 a 7.12).

- [x] 7.1 Un residente ve Inicio, Mi unidad y Accesos, y ninguna pestaña de guardia.
- [x] 7.2 Un guardia ve Inicio, Turno, Accesos y Comunicación, y Comunicación explica su
      estado sin prometer llamadas.
- [x] 7.3 Iniciar, cambiar y cerrar turno desde Turno; el historial aparece en la misma
      pestaña y no en Inicio.
- [x] 7.4 Escanear desde Accesos con turno abierto; sin turno, el bloqueo lleva a Turno.
- [x] 7.5 Crear un pase con solo los tres bloques visibles y con opciones avanzadas
      cerradas.
- [x] 7.6 El lector de pantalla anuncia pestañas, chips de días y resultado del escaneo.
- [x] 7.7 Revisar en dispositivo que ningún control quede por debajo de 48 dp.
- [x] 7.8 `tsc --noEmit` y `openspec validate add-zima-app-shell --strict`. El paquete de
      la app no tiene script `lint`; el gate de tipos es `tsc`.
- [x] 7.9 Build `preview` instalado en dispositivo y QA visual de las siete pantallas.
      Verificado por el usuario en dispositivo el 2026-12-10: login, Inicio, Mi unidad, Accesos
      del residente, crear pase, detalle del pase, Turno, Accesos del guardia, Comunicación y
      la hoja de cuenta, más un pase creado y compartido de punta a punta.
- [x] 7.10 Los "?" abren y cierran la ayuda con un toque; ningún campo repite su etiqueta
      en el placeholder y los errores se ven sin abrir la ayuda.
- [x] 7.11 Compartir un pase creado antes de esta iteración no pide regenerar el link y el
      mensaje nombra al residente y al invitado; el link nuevo mide 16 caracteres tras
      `/p/`.
- [x] 7.12 Con la pestaña Accesos abierta y el turno en curso, un movimiento registrado en
      otra puerta aparece sin tocar nada y sin esperar 30 s; al cambiar de pestaña el
      stream se cierra y al volver se retoma.
- [ ] 7.13 En Opciones avanzadas cada "?" abre una ventana chica, más angosta que la
      pantalla, que se cierra al tocar fuera o con atrás; al desplegar, el botón redondo y el
      marco quedan en color primario y la flecha apunta hacia abajo.
      Falló en dispositivo el 2026-12-10: la ayuda se ve como una ventana centrada sobre un
      fondo oscurecido que cubre la pantalla, con botón "Entendido". Corregido el mismo día:
      `help-hint.tsx` se reescribió como globo anclado al "?" (posición medida con
      `measureInWindow`, debajo o encima según el espacio, sin fondo oscurecido, sin botón,
      cierre por toque fuera o botón atrás) y se eliminó la variante `compact`. Además las
      pestañas del guardia pasaron de párrafos fijos a "?": Escaneo, Iniciar turno, Turno en
      curso, Central de monitoreo y Botón de pánico; los avisos que dependen del estado (sin
      turno, sin puerta asignada, errores) siguen visibles. Falta reverificar en dispositivo
      con un APK nuevo.
