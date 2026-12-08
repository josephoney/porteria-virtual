# Tasks: Navegación por pestañas y usabilidad de Zima QR Access

## 1. Armazón y navegación

- [ ] 1.1 Crear `app/(tabs)/_layout.tsx` con `Tabs` de `expo-router`, ícono y etiqueta por
      pestaña, y `href: null` para las rutas que no aplican al rol.
- [ ] 1.2 Cambiar `homeForRole` a `/inicio` y ajustar `modeForRole` y sus usos en
      `AuthContext`, login y selección de contexto.
- [ ] 1.3 Dejar `app/home.tsx` y `app/scan.tsx` como redirecciones a `/inicio` para no
      romper enlaces ni el historial de navegación guardado.
- [ ] 1.4 Registrar `create`, `pass/[id]` y `notifications` en el `Stack` raíz, fuera del
      grupo de pestañas.
- [ ] 1.5 Extraer el contenido de `home.tsx` a `src/screens/resident-*.tsx` y el de
      `scan.tsx` a `src/screens/guard-*.tsx`, sin cambiar la lógica de datos.
- [ ] 1.6 Verificar que la barra inferior respeta el área segura y no tapa contenido en
      pantallas con gesto de navegación.

## 2. Encabezado y cuenta

- [ ] 2.1 Crear `src/components/app-header.tsx`: marca compacta, título, línea
      `comunidad · unidad`, espacio para la campana e inicial de la persona.
- [ ] 2.2 Hoja de cuenta con correo, contexto activo, "Cambiar de contexto" (a
      `/context`), "Cerrar sesión" con confirmación y versión de la app.
- [ ] 2.3 Quitar los botones "Cerrar sesión" del final de las pantallas de inicio.
- [ ] 2.4 Encabezado del residente sin unidad asignada: mostrar el aviso en Inicio, no un
      contexto vacío.

## 3. Modo guardia

- [ ] 3.1 `inicio` del guardia: estado del turno, punto de acceso, duración, comunidad y
      acción principal ("Iniciar turno" o "Escanear QR").
- [ ] 3.2 `turno`: iniciar turno con selector de punto de acceso, cambiar de punto y
      cerrar turno con confirmación que nombra la acción.
- [ ] 3.3 `turno`: historial de turnos del guardia, movido desde "Mis turnos".
- [ ] 3.4 `accesos`: "Escanear QR", verificación por cédula y actividad del turno en curso.
- [ ] 3.5 `accesos` sin turno abierto: explicar que primero hay que iniciar turno y ofrecer
      "Ir a Turno" en lugar de un escáner deshabilitado sin motivo.
- [ ] 3.6 `comunicacion`: estado futuro explícito y botón de pánico deshabilitado con la
      explicación de cuándo estará disponible.
- [ ] 3.7 Mantener el refresco del turno y de la actividad al volver a una pestaña con
      `useFocusEffect`.

## 4. Modo residente

- [ ] 4.1 `inicio` del residente: saludo, unidad, pases activos y acción principal "Crear
      pase"; sin formularios en la portada.
- [ ] 4.2 `unidad`: unidad, comunidad y responsable desde la sesión.
- [ ] 4.3 `unidad`: lista de integrantes e invitación cuando exista el API de
      `add-delegated-subusers`; hasta entonces, aviso de que la invitación estará
      disponible.
- [ ] 4.4 `accesos`: pases activos, historial con filtros y botón de crear pase, reusando
      la lógica de `history.tsx`.
- [ ] 4.5 Estado vacío del residente sin pases, con la acción de crear el primero.
- [ ] 4.6 Al crear un pase, volver a Accesos y no a la portada, con el pase nuevo visible.

## 5. Formulario de pase progresivo

- [ ] 5.1 Reordenar `create.tsx`: Visitante, Vigencia y Resumen siempre visibles.
- [ ] 5.2 Mover acompañantes, vehículo, restricción de horario, usos y PIN a
      `CollapsibleSection` "Opciones avanzadas", cerrada por defecto.
- [ ] 5.3 Mostrar en el encabezado del bloque cerrado un resumen de lo configurado
      ("Vehículo ABC123 · 2 usos · PIN activo").
- [ ] 5.4 Mantener los errores de validación visibles fuera del bloque cerrado y abrir el
      bloque cuando el error pertenece a un campo oculto.
- [ ] 5.5 Conservar "Crear y compartir" alcanzable sin cerrar el teclado.

## 6. Accesibilidad para personas mayores

- [ ] 6.1 Agregar a `src/theme.ts` el token `touchTarget = 48` y los tamaños mínimos de
      texto.
- [ ] 6.2 Aplicar el mínimo de 48 dp a botones, chips de días, radios de punto de acceso y
      pestañas.
- [ ] 6.3 Agregar `accessibilityRole`, `accessibilityLabel` y `accessibilityState` a
      pestañas, chips y botones de decisión.
- [ ] 6.4 Anunciar con `AccessibilityInfo.announceForAccessibility` el resultado del
      escaneo y el aviso de ingreso registrado.
- [ ] 6.5 Revisar contraste de `textMuted` sobre `surface` y `background` y ajustar el tono
      si no alcanza AA.
- [ ] 6.6 Unificar las confirmaciones destructivas: verbo en el botón y "Cancelar" como
      salida.

## 7. Verificación

- [ ] 7.1 Un residente ve Inicio, Mi unidad y Accesos, y ninguna pestaña de guardia.
- [ ] 7.2 Un guardia ve Inicio, Turno, Accesos y Comunicación, y Comunicación explica su
      estado sin prometer llamadas.
- [ ] 7.3 Iniciar, cambiar y cerrar turno desde Turno; el historial aparece en la misma
      pestaña y no en Inicio.
- [ ] 7.4 Escanear desde Accesos con turno abierto; sin turno, el bloqueo lleva a Turno.
- [ ] 7.5 Crear un pase con solo los tres bloques visibles y con opciones avanzadas
      cerradas.
- [ ] 7.6 El lector de pantalla anuncia pestañas, chips de días y resultado del escaneo.
- [ ] 7.7 Revisar en dispositivo que ningún control quede por debajo de 48 dp.
- [ ] 7.8 `tsc --noEmit`, `pnpm lint` y `openspec validate add-zima-app-shell --strict`.
- [ ] 7.9 Build `preview` instalado en dispositivo y QA visual de las siete pantallas.
