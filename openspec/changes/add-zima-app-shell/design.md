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

| Rol      | Pestaña 1 (Inicio) | Pestaña 2 | Pestaña 3 | Pestaña 4      |
| -------- | ------------------ | --------- | --------- | -------------- |
| Residente | Inicio            | Mi unidad | Accesos   | —              |
| Guardia  | Inicio             | Turno     | Accesos   | Comunicación   |

- **Inicio (guardia):** estado del turno (abierto o cerrado), punto de acceso, duración,
  comunidad y la acción principal. Sin "Mis turnos": ese contenido pasa a Turno.
- **Turno:** iniciar turno con selector de punto de acceso, cambiar de punto, cerrar
  turno e historial de turnos.
- **Accesos (guardia):** "Escanear QR", verificación por cédula y actividad del turno.
- **Comunicación:** estado futuro explícito y botón de pánico deshabilitado con
  explicación. No se promete ninguna llamada al backend que no exista.
- **Inicio (residente):** saludo, unidad, pases activos y acción principal "Crear pase".
- **Mi unidad:** unidad, responsable, integrantes e invitación. La lista de integrantes
  depende de `add-delegated-subusers`; sin ese API la pestaña muestra unidad, responsable
  y un aviso de que la invitación estará disponible.
- **Accesos (residente):** pases activos, historial con filtros y el botón de crear pase.

`create`, `pass/[id]` y `notifications` quedan fuera de las pestañas: se abren encima con
el `Stack` para conservar el gesto de volver y no perder el contexto de la pestaña.

### 3. Pestañas con ícono y texto, no solo ícono

**Decisión:** cada pestaña lleva ícono de `@expo/vector-icons` más etiqueta visible, altura
mínima de 56 dp y etiqueta de 12-13 px en mayúsculas suaves. Seis pestañas nunca; cuatro
como máximo.

**Motivo:** un ícono sin texto obliga a memorizar símbolos, que es exactamente la barrera
que este público reporta.

### 4. Encabezado único

**Decisión:** `src/components/app-header.tsx` recibe el título de la pestaña, muestra la
marca compacta, el saludo o el título, la línea `comunidad · unidad`, un espacio reservado
para la campana y un botón con la inicial de la persona que abre una hoja de cuenta
(correo, contexto activo, cambiar de contexto, cerrar sesión).

**Motivo:** hoy el cierre de sesión está al final del scroll y los datos de la unidad se
repiten en cada pantalla. Un solo componente evita que las pestañas se desalineen.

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
