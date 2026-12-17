# Auditoría de diseño UI/UX — criterios checklist.design

Fecha: 2026-12-16 · Método: auditoría en vivo con navegador (viewport
escritorio 1440px y móvil 390px) contra el stack local.

Alcance auditado:

- **Dashboard web** (`localhost:5174`, rol `admin@porteria.local`) — completo.
- **App Zima, modo residente** (`localhost:8081`, rol `residente@porteria.local`)
  — completo.
- **App Zima, modo guardia** — **no auditable en navegador**: la app redirige
  `mode === 'guard'` en web a `/app-movil` por decisión de diseño (el escaneo
  QR requiere cámara nativa). Pendiente de pasada en teléfono real sobre el APK
  usando los mismos criterios de este documento.

Capturas de referencia (no versionadas, quedan en la raíz del repo):
`audit-login-error.png`, `audit-communities-table.png`, `audit-unidades-table.png`,
`audit-form-unidad.png`, `audit-dashboard-dark.png`, `audit-communities-dark.png`,
`audit-login-zima.png`, `audit-resident-home.png`, `audit-create-pass-form.png`.

Credenciales de prueba: seed local, contraseña `porteria123` para todas las
cuentas (`docs/qa-visual-location-hierarchy.md`).

---

## 1. Dashboard web

### Crítico

- [x] **D-1 · Login · Localización de errores.** El mensaje de credenciales
  inválidas dice "Invalid email or password" en inglés en una interfaz
  totalmente en español. Ruta: `/login`. → Localizar a "Correo o contraseña
  inválidos". Verificar si hay otros mensajes de error sin localizar
  (componente de login y capas de API compartidas).
  *Aplicado 2026-12-17:* los mensajes del API son contrato v1 congelado, se
  traducen en el cliente (`src/lib/error-messages.ts` + `login-form.tsx`), igual
  que la app Zima. Test E2E actualizado.
- [x] **D-2 · Tablas · Accesibilidad en acciones de solo-icono.** Botones de
  acción en filas (Editar, Eliminar, Invitar) en `/admin/communities`,
  `/admin/units`, `/admin/invitations`: verificar `aria-label` presente y
  descriptivo en cada botón sin texto visible.
  *Verificado 2026-12-17:* falso positivo — todos los botones de solo-ícono ya
  tienen `aria-label` descriptivo (UnitsPage, UsersTable, AdminPanel).

### Mayor

- [x] **D-3 · Resumen · Affordance en summary cards.** Los cards
  (Comunidades, Agrupadores, …) no comunican si son clicables (sin hover ni
  indicación de acción). Ruta: `/admin`. → Definir: o los hacen navegables con
  hover/foco explícito, o se dejan como puro dato.
  *Aplicado:* con `href` opcional en `SectionCards`, las 5 tarjetas del resumen
  navegan a su sección con hover elevado y foco visible. Ajuste posterior
  (2026-12-17): se quitó la pista "Ver →" y la tarjeta conserva los márgenes del
  `Card` original.
- [x] **D-4 · Bitácora · Formato en filtros de fecha.** Los campos "Desde" /
  "Hasta" no indican el formato esperado (DD/MM/AAAA). Ruta:
  `/analysis/bitacora-accesos`.
  *Verificado:* no aplica — son `input[type=date]` nativos, que el navegador
  muestra en el formato local del usuario.
- [x] **D-5 · Nueva unidad · Ayuda en cascada.** El formulario "Nueva unidad"
  tiene combobox en cascada sin orientación de orden de selección, y el campo
  "Sub-unidad" es texto libre sin validación visible. Ruta: `/admin/units`.
  *Aplicado:* cada nivel se deshabilita hasta elegir el padre, con placeholder
  "Primero elige …" (`CreateUnitDialog`).
- [x] **D-6 · Invitaciones · Contraste de badges en modo oscuro.** "Pendiente"
  y "Cancelada" pierden diferenciación cromática en dark mode. Ruta:
  `/admin/invitations`. → Ajustar tokens `state-*` del tema oscuro.
  *Aplicado:* `--state-neutral-*` casi gris y `--state-warning-bg` más ámbar en
  `.dark` (`theme.css`).
- [x] **D-7 · Mi organización · Máscara de NIT.** El campo NIT acepta
  "900464667" sin formato visual ni validación de patrón. Ruta:
  `/admin/organization`. → Máscara `900.464.66-7` o al menos placeholder de
  ejemplo.
  *Aplicado:* visualmente se agrupa como `900.464.667` (el estado y lo que
  guarda la API siguen siendo los 9 dígitos crudos); placeholder de ejemplo.

### Menor

- [x] **D-8 · Resumen · Estado vacío de la gráfica.** La gráfica de actividad
  muestra solo los ejes cuando no hay datos; falta un empty state explícito.
  *Aplicado:* `ChartAreaInteractive` muestra empty state con ícono y texto cuando
  no hay datos ni actividad (series todo-cero).
- [x] **D-9 · Estructura · Contraste del tab inactivo.** Tabs "Secciones" /
  "Esquema": el tab inactivo queda con contraste bajo. Ruta:
  `/admin/sections`.
  *Aplicado:* `text-foreground/60` → `/80` en `TabsTrigger` (todas las tabs).
- [x] **D-10 · Usuarios · Discoverability de ayuda.** Los iconos "Ayuda:
  Membresía" / "Ayuda: Acciones" no insinúan su tooltip hasta el hover. Ruta:
  `/admin/users`.
  *Aplicado:* el `HelpHint` lleva siempre círculo con fondo y borde visibles.
- [x] **D-11 · Reportes · Iconos en cards de resumen.** ACCESOS / AUTORIZADOS
  en mayúsculas sin icono distintivo; lectura plana. Ruta:
  `/analysis/reports`.
  *Aplicado:* `MetricCard` acepta ícono; las familias de accesos y turnos
  llevan uno distintivo por métrica.

### Lo que ya cumple (no tocar)

Consistencia de patrones de tabla, títulos que no duplican el nav, loading con
skeletons/spinners, foco visible con Tab, dark mode funcional, empty states de
tablas con mensaje útil.

---

## 2. App Zima — modo residente

### Mayor

- [x] **Z-1 · Crear pase · Jerarquía de botones.** "Cancelar" (variante ghost)
  compite visualmente con "Crear y compartir" en el pie del formulario. Ruta:
  `/create`. → Bajar Cancelar a texto plano o separarlo del par.
  *Aplicado:* Cancelar pasó a enlace de texto centrado (área táctil ≥48 px).
- [x] **Z-2 · Guardia (código) · Área táctil del botón cerrar.** El botón (X)
  del sheet de resultado de escaneo mide 32 px visibles; el propio comentario lo
  reconoce. Aunque la pantalla es de guardia, el componente está en el bundle:
  verificar en la pasada con APK. Archivo:
  `apps/zima-qr-access/src/screens/guard-scan.tsx`. → 44 px o `hitSlop` mayor.
  *Aplicado:* 44×44 con `hitSlop={12}`; confirmar en la pasada con APK.
- [x] **Z-3 · Badges · Tamaño de fuente mínimo.** Texto de badges a 12 px
  (`typography.tiny`) sobre fondo oscuro. → Subir a 13–14 px los badges de
  estado con información relevante.
  *Aplicado:* `badgeLabel` a 13 px en `src/components/ui.tsx`.

### Menor

- [x] **Z-4 · Login · Toggle de contraseña.** Sin indicador mostrar/ocultar
  contraseña. Ruta: `/`.
  *Aplicado:* `Field` muestra "Ver/Ocultar" cuando `secureTextEntry` (todas las
  contraseñas de la app).
- [x] **Z-5 · Crear pase · Selector de vigencia en 390 px.** Los 4 botones
  segmentados con `flexBasis: 48%` pueden generar un wrap feo; verificar en
  dispositivo real.
  *Aplicado:* `maxWidth: 170` en el segmento → rejilla 2×2 pareja; confirmar en
  dispositivo.
- [x] **Z-6 · Guardia · Loading inconsistente.** "Cargando turno…" es texto
  atenuado en vez del componente `LoadingView`. Unificar cuando se audite el
  APK.
  *Aplicado:* se usa `LoadingView message="Cargando turno…"`.

### Lo que ya cumple (no tocar)

Áreas táctiles de ~52 px en acciones principales e iconos "?", contraste AA del
texto atenuado (#8A97B1 sobre #0B1220), un solo CTA dominante por pantalla,
labels sin duplicar placeholders, errores en español comprensibles.

---

## 3. App Zima — modo guardia (pendiente)

Requiere teléfono real con APK. Pasada con los mismos criterios: tabs Inicio
(informativo, sin botones redundantes), Turno (selector de puerta, un solo CTA),
Accesos (lista en vivo, empty state, cámara denegada — ¿mensaje claro?),
Comunicación (popovers anclados). Anotar hallazgos como sección nueva de este
documento.

---

## 3-bis. Estado de remediación (2026-12-17)

D-1…D-11 y Z-1…Z-6 aplicados y verificados con `tsc`, `eslint`, `check:theme`,
`prettier` y re-pasada en navegador (login en español, tarjetas navegables,
empty state de gráfica, tabs legibles, NIT agrupado). Pendientes solo de
verificación física: Z-2/Z-5/Z-6 en APK/dispositivo (código ya corrige el
requisito) y la sección 3 completa.

---

## 4. Contexto de la auditoría

- Stack local: API `:3000`, dashboard `:5174`, Expo web `:8081`, Postgres `:5432`.
- Los criterios usados son las categorías públicas de
  [checklist.design](https://www.checklist.design): claridad, consistencia,
  contraste/legibilidad, formularios, feedback, tablas, navegación, estados
  (vacío/carga/error) y mobile UX (táctil ≥44 px, teclado, pulgar).
- Convenciones de copy del proyecto que ya se aplicaron y hay que respetar al
  corregir: `docs/design-system.md` y la regla de label vs placeholder, ayuda
  tras icono "?", una acción por pantalla.
