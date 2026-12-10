## Context

`app/_layout.tsx` declara un único `Stack`. `home.tsx` y `scan.tsx` son la raíz de cada
rol y apilan todo su contenido en tarjetas: perfil, acciones, pases, turno, escáner,
actividad e historial. La navegación es desplazamiento vertical, el cierre de sesión vive
al final de la lista y el formulario de pase muestra siete tarjetas a la vez. La app es
solo modo oscuro y el público principal son residentes mayores.

Restricciones del stack: Expo SDK 58, `expo-router` ~58, React Native 0.88, sin librería
de UI externa (`src/components/ui.tsx` es la base) y un solo APK interno por iteración,
así que el cambio debe entrar de una vez y sin dependencias nuevas innecesarias.

## Goals / Non-Goals

**Goals:**

- Navegación inferior estable y predecible por rol.
- Encabezado que siempre diga quién es la persona y en qué unidad está.
- Separar turno, escaneo y registro en pestañas que no compitan entre sí.
- Formulario de pase que muestre solo lo necesario y expanda el resto.
- Accesibilidad mínima para personas mayores: toques, tamaño de texto, contraste y
  confirmaciones.
- Dejar el armazón listo para la campana de notificaciones sin rehacer pantallas.

**Non-Goals:**

- Cambiar el API o el modelo de datos.
- Implementar comunicación con la central o el botón de pánico.
- Modo claro, animaciones complejas o gestos ocultos.
- Rediseñar el dashboard web.

## Decisions

### 1. Un grupo `(tabs)` con pestañas calculadas por rol

**Decisión:** `app/(tabs)/_layout.tsx` renderiza `Tabs` de `expo-router` y arma la lista de
`Tabs.Screen` según `modeForRole(role)`. Las rutas que no aplican al rol se registran con
`href: null` para que la URL exista pero no se muestre. Las pantallas se implementan una
vez (`inicio`, `unidad`, `accesos`, `turno`, `comunicacion`) y cada una decide qué
componente mostrar según el rol cuando los dos roles comparten ruta.

La pestaña de inicio se llama `inicio.tsx` y no `index.tsx`: `app/index.tsx` ya es el login
y dos rutas no pueden resolver a `/`.

**Alternativas:** dos grupos separados `(resident)` y `(guard)` con layouts propios. Se
descartan: duplican el armazón, duplican estilos y obligan a mantener dos mapas de rutas
que se van a desincronizar en la primera iteración.

**Consecuencia:** `homeForRole` deja de devolver `/home` y `/scan`. Devuelve `/inicio` para
los dos roles y la pestaña inicial se resuelve por rol. `home.tsx` y `scan.tsx` se
conservan como redirecciones para no romper enlaces guardados ni el estado de la
navegación anterior.

### 2. Mapa de pestañas

| Rol       | Pestaña 1 (Inicio) | Pestaña 2 | Pestaña 3 | Pestaña 4    |
| --------- | ------------------ | --------- | --------- | ------------ |
| Residente | Inicio             | Mi unidad | Accesos   | —            |
| Guardia   | Inicio             | Turno     | Accesos   | Comunicación |

- **Inicio (guardia):** pantalla informativa, sin acciones. Saludo con el nombre
  ("¡Bienvenido, <nombre>!"), estado del turno (abierto o cerrado, hora de inicio y
  duración), comunidad, puerta asignada con su tipo y sentido, y rol. No ofrece escanear,
  iniciar turno ni "Ver turno": esos botones solo llevaban a otra pestaña a repetir el
  mismo toque, y la pestaña se recarga sola al recibir el foco.
- **Turno:** iniciar turno con el selector de punto de acceso —la puerta asignada va
  preseleccionada y el botón nombra la puerta elegida ("Iniciar turno en <puerta>")—,
  cambiar de punto, cerrar turno e historial de turnos. Con turno abierto los únicos
  botones son "Cambiar de acceso" y "Cerrar turno": sin escanear (vive en Accesos) y sin
  "Actualizar" (la pestaña se recarga al recibir el foco).
- **Accesos (guardia):** "Escanear QR", verificación por cédula y actividad del turno.
  La actividad se refresca sola: al recibir el foco y cada 30 s mientras la pestaña está
  en pantalla, en silencio cuando ya hay una lista visible. Sin botón "Actualizar".
- **Comunicación:** estado futuro explícito y botón de pánico deshabilitado con
  explicación. No se promete ninguna llamada al backend que no exista.
- **Inicio (residente):** saludo, unidad, pases activos y una sola acción "Crear pase".
  Con pases, el botón va arriba de la lista; sin pases, el mismo botón vive dentro del
  estado vacío y no se repite: dos botones para lo mismo era el caso más común de ruido.
- **Mi unidad:** unidad, responsable, integrantes e invitación. La lista de integrantes
  depende de `add-delegated-subusers`; sin ese API la pestaña muestra unidad, responsable
  y un aviso de que la invitación estará disponible.
- **Accesos (residente):** pases activos, historial con filtros y el botón de crear pase.

`create`, `pass/[id]` y `notifications` quedan fuera de las pestañas: se abren encima con
el `Stack` para conservar el gesto de volver y no perder el contexto de la pestaña.
`notifications` se registra en el `Stack` cuando `add-zima-app-notifications` crea el
archivo: registrar hoy una ruta inexistente rompe el armazón.

### 3. Pestañas con ícono y texto, no solo ícono

**Decisión:** cada pestaña lleva ícono más etiqueta visible, altura de barra de 64 dp más
el área segura y etiqueta de 12 px. Seis pestañas nunca; cuatro como máximo.

**Motivo:** un ícono sin texto obliga a memorizar símbolos, que es exactamente la barrera
que este público reporta.

**Alternativas:** `@expo/vector-icons` se descartó porque no está instalado y arrastra una
fuente de íconos completa; los cuatro glifos se dibujan con `react-native-svg`
(`src/components/tab-icons.tsx`), que ya es dependencia por el QR. El color lo decide la
pestaña según el foco, para que el ícono use el mismo tono que su etiqueta.

### 4. Encabezado único

**Decisión:** `src/components/app-header.tsx` recibe el título de la pestaña, muestra la
marca compacta, el saludo o el título, la línea `comunidad · unidad`, un espacio reservado
para la campana y un botón con la inicial de la persona que abre una hoja de cuenta
(correo, contexto activo, cerrar sesión).

**Motivo:** hoy el cierre de sesión está al final del scroll y los datos de la unidad se
repiten en cada pantalla. Un solo componente evita que las pestañas se desalineen.

**Alternativas:** la hoja iba a ofrecer "Cambiar de contexto" con un enlace a `/context`.
No es posible: `POST /api/auth/context` exige el `selectionToken` que emite el login, así
que esa pantalla no puede abrirse con la sesión ya activa. En su lugar la hoja explica que
para cambiar de unidad o de rol hay que cerrar sesión y volver a entrar.

### 5. Acciones destructivas confirmadas y consistentes

**Decisión:** cerrar turno, revocar pase y cerrar sesión piden confirmación con el mismo
diálogo, con el verbo en el botón ("Cerrar turno", "Revocar pase") y nunca con "Sí/No".

### 6. Formulario de pase progresivo

**Decisión:** quedan siempre visibles tres bloques:

1. **Visitante**: nombre, apellido, documento.
2. **Vigencia**: Hoy · Mañana · Varios días · Recurrente. Al elegir "Varios días" o
   "Recurrente" aparecen solo las fechas y días que ese modo necesita, como ya hace hoy.
3. **Resumen** con la frase que describe el pase y el botón "Crear y compartir".

Todo lo demás (acompañantes, vehículo, restricción de horario, usos y PIN) se mueve a
`Opciones avanzadas`, una `CollapsibleSection` cerrada por defecto con un resumen de una
línea de lo que está configurado ("Vehículo ABC123 · 2 usos · PIN activo").

**Motivo:** el caso frecuente es un visitante de hoy con un uso. Los siete bloques
actuales hacen que ese caso se vea como una configuración técnica.

**Alternativas:** un asistente de varios pasos. Se descarta en esta iteración: agrega
pantallas y botones "Siguiente", y el formulario completo todavía cabe en dos pantallas.

### 7. Base de accesibilidad

**Decisión:** tokens nuevos en `src/theme.ts`:

- `touchTarget = 48` para todo control tocable, incluidos los chips de días.
- Cuerpo de texto mínimo 16 px; el texto secundario no baja de 15 px y usa el color
  `textMuted` que ya pasa contraste AA sobre `#0B1220`.
- Área de la acción principal al menos 52 px de alto y siempre al alcance del pulgar.
- `accessibilityRole`, `accessibilityLabel` y `accessibilityState` en pestañas, chips de
  días, botones de decisión y hojas modales.
- `AccessibilityInfo.announceForAccessibility` en el resultado del escaneo y en el aviso
  de ingreso registrado.

**Motivo:** el guardia trabaja de pie y con una mano; el residente puede tener baja visión
o temblor. Los ajustes son tokens, no rediseño, y se verifican con el lector de pantalla
del sistema.

### 8. La ayuda va en un ícono, no en un párrafo

**Decisión:** `src/components/help-hint.tsx` exporta `HelpHint` (círculo "?" de 28 dp con
`hitSlop` de 12, que abre un globo con el título y la explicación) y `HelpTitle` (título con
su "?" al lado). Las explicaciones fijas de `create`, `guard-profile` y las pestañas del
guardia viven ahí; los errores y los avisos que dependen de lo que la persona acaba de elegir
siguen a la vista.

Dos reglas acompañan al componente:

1. **El placeholder no repite la etiqueta.** `label="Nombre"` con `placeholder="Nombre"`
   mostraba la misma palabra dos veces. Se quita el placeholder cuando no agrega nada; se
   conserva cuando da formato o ejemplo (`ABC123`) o cuando nombra el estado vacío
   ("Sin vencimiento").
2. **La pantalla no repite el título del encabezado.** `create` mostraba "Nuevo pase" en
   el encabezado del `Stack` y otra vez en el cuerpo, con una introducción de tres líneas
   antes del primer campo. El título queda solo en el encabezado y esa introducción pasa a
   la ayuda de la tarjeta Visitante.

**Motivo:** el público son residentes mayores y un formulario largo. Cada párrafo entre
campos separa la etiqueta del campo que hay que llenar, y repetir el texto en la etiqueta y
en el placeholder duplica la lectura sin agregar información.

**Alternativas:** `Tooltip` nativo del sistema (no existe en React Native sin librería) y
texto siempre visible en letra chica (el problema que se quiere quitar). No se usa
`@expo/vector-icons`: el "?" es texto.

**Consecuencia:** el texto de ayuda no puede ser la única fuente de un error ni de una
advertencia; "Opcional" en `guard-profile` queda en el título de la tarjeta
("Emergencias (opcional)") para que se lea sin abrir nada.

### 9. El pase del residente no dibuja el QR

**Decisión:** el detalle del pase muestra estado, visitante, destino y vigencia. El QR
rotativo se retira de la app porque quien lo muestra es el invitado: el residente autoriza y
comparte. La acción principal pasa a ser "Compartir QR", con un glifo de QR de 20 px en el
botón, y "Copiar link" desaparece porque la hoja del sistema ya permite copiar.

El link sale de `shareUrl` del detalle (`GET /api/passes/:id` lo reconstruye desde el token
cifrado). Antes la app solo guardaba el link del momento de crear y, al compartir un pase ya
creado, pedía regenerarlo con el aviso "el link anterior dejará de funcionar": eso rompía el
link que el invitado ya tenía en su teléfono. Ahora ese diálogo queda solo para links
vencidos o filas sin token legible.

**Mensaje compartido:** "<residente> autoriza a <visitante> a ingresar a <destino>. Abre el
link: <url>". El `locationPath` llega como "Torre A / Piso 1 / A-101"; en la frase los
separadores se cambian por espacios.

**Links cortos:** `randomLinkToken()` genera base64url de 12 bytes (16 caracteres, 96 bits)
en lugar de hex de 32 bytes (64 caracteres). El servidor valida por hash, no por formato, así
que los links viejos siguen funcionando: solo cambia el largo de los nuevos.

**Alternativas:** un acortador con tabla propia y redirección. Se descarta: suma tabla, ruta
y un punto de fallo más para ahorrar caracteres que el token corto ya resuelve.

## 10. Bitácora en vivo en la app del guardia

La actividad del turno se sondeaba cada 30 s mientras la pestaña estaba en foco. Con dos
puestos abiertos eso significa que el guardia ve el movimiento del otro hasta medio minuto
después: el panel del admin, que escucha `/api/bitacora/stream`, siempre va adelante.

**Decisión:** la app usa el mismo canal que el panel. `src/hooks/use-bitacora-stream.ts`
lee el `text/event-stream` con `expo/fetch` —`EventSource` no existe en React Native y
además no puede enviar el header `Authorization`— y avisa por cada frame `event: entry`.
La pantalla agrupa las ráfagas: dos o más movimientos seguidos disparan una sola recarga de
la lista filtrada por turno.

**Ciclo de vida:** el socket se abre solo con la pestaña visible (los tabs quedan montados,
así que el foco se sigue con `useFocusEffect`), se cierra al salir, se reconecta a los 3 s si
se cae y renueva la sesión cuando el stream responde 401. El sondeo de 30 s se mantiene como
respaldo para redes que cortan los sockets largos.

**Alternativas:** bajar el sondeo a 5 s. Se descarta: no es instantáneo, multiplica las
peticiones por puesto y deja el mismo problema con varios turnos abiertos.

## 11. Ayuda compacta y bloque desplegable evidente

Las opciones avanzadas del pase juntan cinco controles con su explicación. Con párrafos
visibles la tarjeta crecía hasta que el residente perdía de vista el botón de crear; y una
ventana centrada sobre un fondo oscurecido tapaba el formulario para leer dos líneas.

**Decisión:** la ayuda es un globo anclado al "?". Al tocarlo, `measureInWindow` da la
posición del ícono y el globo se dibuja 6 pt debajo (o encima si no cabe), con 288 pt de ancho
máximo y 12 pt de margen contra los bordes; el resto de la pantalla no se oscurece, no hay
botón "Entendido" y cualquier toque fuera del globo —o el botón de atrás— lo cierra. Iba a
servir igual en el navegador y en la app, así que hay una sola forma de mostrarla y `compact`
se eliminó. El lector de pantalla la lee como un solo elemento y el gesto de escape la cierra.
Las explicaciones que no cambian con el estado de la pantalla («Sólo entrada», «Restringir
horario», «Si el visitante no trae QR, verifica con la cédula») pasan del texto visible detrás
del "?"; los avisos que sí cambian —entrada inmediata, errores de validación, "Sin turno
abierto"— se quedan a la vista.

**Desplegable:** el glifo `▸`/`▾` suelto no se leía como control. Ahora es un botón redondo de
32 dp con borde, que se rellena en color primario al abrir, y el marco de la sección entera
cambia al color primario con un fondo teñido: se ve dónde empieza y dónde termina el bloque
abierto, que era la otra mitad del problema.

**Alternativas:** la hoja inferior con "Entendido" (un paso de más para leer dos líneas) y la
ventana centrada sobre fondo oscuro (se leía como un popup que cubría la pantalla y obligaba
a cerrarla para ver el campo que explicaba).

## Estructura de rutas

```text
app/
  _layout.tsx            Stack raíz: index, context, no-mode y (tabs)
  (tabs)/
    _layout.tsx          Tabs por rol
    inicio.tsx           Inicio del residente o del guardia
    unidad.tsx           Mi unidad (residente)
    accesos.tsx          Pases (residente) / escáner y registro (guardia)
    turno.tsx            Turno del guardia
    comunicacion.tsx     Comunicación (guardia)
  create.tsx             Encima de las pestañas
  pass/[id].tsx          Encima de las pestañas
  notifications.tsx      Encima de las pestañas (lo llena add-zima-app-notifications)
  home.tsx, scan.tsx     Redirecciones a /inicio
```

## Risks / Trade-offs

- **[Riesgo] Cambio de rutas** → `homeForRole`, las pruebas manuales y cualquier enlace
  guardado apuntan a `/home` y `/scan`. Mitigación: redirecciones y una sola tarea que
  actualiza `roles.ts` junto con el layout.
- **[Riesgo] El guardia pierde la vista "todo en una pantalla"** → Mitigación: el Inicio
  muestra estado del turno, punto de acceso, duración y la acción principal, y el escáner
  queda a un toque en Accesos.
- **[Trade-off] Cuatro pestañas para el guardia** → se acepta porque Comunicación es el
  lugar estable del pánico; si más adelante aparece un quinto destino, se agrupa dentro de
  Inicio.
- **[Riesgo] Ocultar campos en Opciones avanzadas** → alguien puede no encontrar el
  vehículo. Mitigación: el resumen nombra lo configurado y el bloque cerrado muestra
  "Vehículo, horario, usos y PIN".
- **[Riesgo] Mi unidad sin API** → Mitigación: la pestaña funciona con la sesión y muestra
  el aviso de invitación pendiente hasta que `add-delegated-subusers` esté implementado.

## Open Questions

- ¿La pestaña Comunicación debe llamarse "Comunicación" o "Central"? Propuesta: la primera,
  porque incluirá comunicados además de la llamada.
- ¿El residente necesita una cuarta pestaña de Notificaciones en lugar de la campana?
  Propuesta: campana en el encabezado; las pestañas quedan para tareas, no para avisos.
