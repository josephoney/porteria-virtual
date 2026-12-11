# Design System — Dashboard

Fuente única de verdad para el dashboard de Portería Virtual. El objetivo es que toda
pantalla nueva use los mismos tokens, componentes y estados sin inventar estilos
paralelos.

## Stack

- React + TypeScript.
- Tailwind CSS 4 con tokens en `apps/dashboard/src/index.css`.
- shadcn/ui + Radix en `apps/dashboard/src/components/ui`.
- Iconos Remixicon.
- Stacks tipográficos del sistema para UI, títulos y datos técnicos (definidos en `theme.css`).
- Fuentes self-hosted: Inter Variable para UI y títulos, Geist Mono Variable para datos técnicos.
- `cn()` de `src/lib/utils.ts` para componer clases.

## Tokens

Todos los colores viven en `@theme` de `index.css`. No se usan hex, `rgb()` ni `oklch()`
sueltos en componentes.

| Token                                           | Uso                              |
| ----------------------------------------------- | -------------------------------- |
| `background` / `foreground`                     | Fondo y texto base               |
| `card` / `card-foreground`                      | Tarjetas y paneles               |
| `popover` / `popover-foreground`                | Menús, tooltips y overlays       |
| `primary` / `primary-foreground`                | Acción principal y foco de marca |
| `secondary` / `secondary-foreground`            | Acción secundaria                |
| `muted` / `muted-foreground`                    | Superficies y texto de apoyo     |
| `accent` / `accent-foreground`                  | Selección y hover destacado      |
| `destructive` / `destructive-foreground`        | Errores y acciones destructivas  |
| `warning` / `warning-foreground` / `warning-bg` | Advertencias y badges            |
| `border` / `input` / `ring`                     | Bordes, controles y foco         |
| `sidebar-*`                                     | Navegación lateral               |

### Paleta Corporate Contrast

Azul marino como texto y estructura, canvas y superficies blancas y acentos azules. El
gris puro queda sólo en textos de apoyo: secundarios y hover llevan tinte azul para
que los bloques se distingan entre sí. Las únicas fuentes de estos valores son
`:root` y `.dark` de `theme.css`.

| Token                                  | Claro                 | Oscuro                |
| -------------------------------------- | --------------------- | --------------------- |
| `background`                           | `#ffffff`             | `#081222`             |
| `foreground`                           | `#142b59`             | `#e9eefb`             |
| `card` / `popover`                     | `#ffffff`             | `#101f36`             |
| `primary`                              | `#3157a4`             | `#6f9bf0`             |
| `secondary`                            | `#dfe9f8`             | `#17283f`             |
| `muted`                                | `#e3ebf6`             | `#16243c`             |
| `muted-foreground`                     | `#55657d`             | `#9fb0c8`             |
| `accent`                               | `#d3e3f9`             | `#1c3252`             |
| `border`                               | `#cfdbe9`             | `#263a58`             |
| `input`                                | `#c3d2e4`             | `#32496b`             |
| `destructive`                          | `#c62828`             | `#f87171`             |
| `success`                              | `#15803d`             | `#22c55e`             |
| `warning` / `warning-bg`               | `#d97706` / `#fef3c7` | `#f59e0b` / `#3a2c10` |
| `ring`                                 | `#3478b9`             | `#6f9bf0`             |
| `primary-foreground`                   | `#ffffff`             | `#061020`             |
| `table-head` / `table-head-foreground` | `#dfe9f5` / `#34485f` | `#142c4a` / `#c6d5e9` |

En claro el canvas es blanco igual que las tarjetas: la separación la dan el borde
(`#cfdbe9`), la banda del encabezado de tabla y la sombra de los overlays, no un
fondo más oscuro.

Los estados de badge y aviso usan tokens propios (`state-success-*`, `state-warning-*`,
`state-danger-*`, `state-neutral-*`), siempre fondo suave + texto del mismo tono.
`Badge` trae las variantes listas (`success`, `warning`, `destructive`, `secondary`,
`outline`); no uses clases ad hoc ni `bg-success`/`bg-emerald-500` para un estado.

El navy `#142b59` es el texto principal y el texto sobre superficies azul suave; el
azul interactivo `#3478b9` queda para el anillo de foco y `chart-3`. Los gráficos
suman teal y violeta (`chart-4`, `chart-5`) para no repetir azules.

Radios: `--radius-lg`, `--radius-md`, `--radius-sm`. No uses `rounded-[13px]` salvo que
el componente lo requiera por geometría.

Sombras: preferí `border` + `bg-card`. Las sombras fuertes quedan reservadas para
overlays.

## Tipografía

- UI y títulos: `font-sans` / `font-heading` → **Inter Variable**, self-hosted con
  `@fontsource-variable/inter`.
- Datos técnicos (IDs, códigos, timestamps, slugs): `font-mono` → **Geist Mono
  Variable**, self-hosted con `@fontsource-variable/geist-mono`.
- Usá `font-bold tracking-tight` o `tracking-widest uppercase` para labels de
  sección.
- Las familias viven en `theme.css` (`--font-ui`, `--font-heading-font`,
  `--font-code`). Si necesitás otra tipografía, cargala con `@fontsource` y
  apuntá esos tokens a la familia; no uses Google Fonts en runtime.

## Dark mode

- Los tokens oscuros se definen en `.dark` con los mismos nombres.
- `src/lib/theme.ts` aplica el tema y persiste la elección en `localStorage`
  (`porteria-theme`).
- `NavUser` está en el footer del sidebar y permite abrir Cuenta, Notificaciones, cambiar contexto/tema y cerrar sesión.
- Todo componente nuevo debe verse bien en claro y oscuro; no uses colores fijos.
- El anillo de foco usa `--ring` a opacidad completa (`focus-visible:ring-ring`): azul
  primario en claro y azul claro en oscuro. No uses `ring-ring/30` ni `/50`, porque sobre el
  fondo queda por debajo de 3:1 y el foco se vuelve invisible.
- La pantalla de acceso (`AuthShell`) es siempre clara, aunque el sistema pida oscuro:
  `.auth-shell` comparte el bloque de tokens claros y fija `color-scheme: light`. Si no,
  la tarjeta y los campos (fijos en blanco) heredan texto claro y el `fieldtext` del
  navegador pinta lo escrito de blanco sobre blanco — pasa en Chrome móvil con modo
  oscuro. Los campos del login llevan `color` y `caret-color` explícitos por lo mismo.

## Componentes permitidos

Catálogo en `src/components/ui`:

- `Button`: variantes `default`, `secondary`, `outline`, `ghost`, `destructive`, `link`;
  tamaños `xs`, `sm`, `default`, `lg`, `icon*`.
- `Badge`: variantes `default`, `secondary`, `success`, `info`, `warning`, `destructive`,
  `outline`, `ghost`, `link`. Los estados positivos usan `success` (verde suave), no
  `secondary`: un badge azul gris no se distingue del texto normal.
- `Field`, `Label`, `Input`, `NativeSelect`, `Select`: estructura de formularios.
  `NativeSelect` (`components/ui/native-select.tsx`) es un `<select>` nativo con los
  mismos estilos que `Input`; usalo para listas cortas y fijas (país, tipo, días de
  retención) donde no hace falta el popover de Radix.
- `ConfirmDialog` (`components/ui/confirm-dialog.tsx`): confirmación accesible para
  acciones destructivas, con `pending` y variante `destructive`. El foco inicial cae en
  Cancelar para que Enter no confirme por accidente.
- `SectionCards` (`components/layout/SectionCards.tsx`): grilla estándar de métricas.
  No armes tarjetas de métrica a mano.
- `panel` (utilidad CSS en `src/index.css`): superficie de tablas y secciones
  (`rounded-4xl` + borde + `bg-card`) sin la sombra de `Card`. Usala en lugar de repetir
  `rounded-4xl border border-border bg-card`.
- `InvitationUnitChips` (`components/admin/InvitationUnitChips.tsx`): chips compactos
  de unidades para listados de invitaciones. Usa `Badge` y muestra la ruta en `title`.
- `UnitInviteSelectionBar` (`components/admin/UnitInviteSelectionBar.tsx`): barra fija
  de selección múltiple con conteo, acción principal y limpiar.
- `Card`, `Table`, `Tabs`, `Dialog`, `Sheet`, `Sidebar`, `Alert`, `Tooltip`, `Separator`,
  `Skeleton`, `Avatar`, `DropdownMenu`.
- Iconos: Remixicon. Un botón icon-only SIEMPRE lleva `aria-label`.

Si hace falta un primitivo nuevo, se agrega a `components/ui`, se documenta acá y se
justifica en el PR.

## Formularios

Patrón:

```tsx
<Field>
  <Label htmlFor="email">Email</Label>
  <Input id="email" {...fieldA11y('email', error)} />
  {error && (
    <p id="email-error" role="alert" className="text-xs text-destructive">
      {error}
    </p>
  )}
</Field>
```

Reglas:

- Label siempre visible; no uses placeholder como único label.
- Error inline debajo del campo y anunciado con `role="alert"` o `aria-live`.
- `aria-invalid` y `aria-describedby` en el control.
- Para no repetir el wiring de ARIA y las validaciones triviales, usá los helpers de
  `src/lib/form.ts`:
  - `fieldA11y(id, error)`: devuelve `aria-invalid` y `aria-describedby`
    (`<id>-error`) listos para esparcir en el control.
  - `requiredError(value, label)`, `emailError(value, label?)`,
    `minLengthError(value, min, label)`: devuelven el mensaje o `''`.
  - `hasErrors(errors)`: corta el submit cuando hay algún mensaje.
- El `id` del error SIEMPRE es `<id-del-control>-error`; si hay texto de ayuda, el
  `aria-describedby` concatena ambos ids separados por espacio.
- Al escribir en el campo se limpia su error (`setErrors(prev => ({ ...prev, campo: '' }))`).
- Validá en el cliente con `noValidate` en el `<form>` para que el mensaje inline
  reemplace la burbuja nativa del navegador.
- El botón de submit se deshabilita y muestra estado pendiente mientras corre.
- Toda acción destructiva abre un `Dialog` de confirmación con copy explícito y botón
  `destructive`.

## Tablas

- La tabla vive dentro de `panel` (superficie blanca): con canvas blanco, tarjeta y
  fila comparten el mismo blanco y la contención la dan el borde y la banda del header.
- Header con `bg-table-head` y `text-table-head-foreground`: 12 px, semibold,
  mayúsculas y opaco (se usa sticky en bitácoras). Borde inferior por `border-border`.
- Todas las tablas (plataforma, comunidades, estructura, unidades, invitaciones,
  usuarios, bitácoras y reportes) comparten el mismo envoltorio: `panel
overflow-x-auto` sobre el canvas, tipografía 14 px, header de 12 px y badges de
  estados con los mismos criterios.
- Hover de fila `bg-secondary/40`; la fila expandida anula el hover (`hover:bg-transparent`).
- Columnas numéricas (niveles, unidades, contadores) alineadas a la derecha con
  `tabular-nums` y su header también a la derecha.
- Valores vacíos con `—` en `text-muted-foreground/60`, para no competir con datos reales.
- El mismo estado usa el mismo color en todas las pantallas. El mapa completo está en
  «Badges»: verde teñido para lo concedido, ámbar para lo pendiente, rojo para lo
  rechazado, gris para lo que ya no sirve y outline para identificadores.
- Panel desplegable de fila: celda `bg-muted/60`, tarjeta `bg-card + shadow-sm` y campos
  agrupados por secciones (general/ubicación, administración/acceso, estructura) con
  `h3` micro-label, para que el bloque no se lea como una sola lista larga.
- Header consistente; acciones a la derecha.
- Siempre cubrir `loading` (skeleton), `empty` y `error` con reintento.
- Paginación muestra página/total y deshabilita extremos.
- En mobile: scroll horizontal o cards; nunca columnas aplastadas.
- Fechas y IDs con `font-mono`; estados con `Badge`.
- Icon buttons con `aria-label`.

## Badges

Un badge = un significado, un color. Todas las pantallas usan las mismas variantes de
`ui/badge.tsx`; un estado nunca se pinta con clases propias (`bg-success`,
`bg-emerald-500`) ni con la variante sólida `default`.

| Variante      | Fondo / texto (claro) | Significados                                                                |
| ------------- | --------------------- | --------------------------------------------------------------------------- |
| `success`     | `#dcfce7` / `#166534` | activo, abierto, aceptado, en turno, ingresó, concedido, válido, creado     |
| `warning`     | `#fef3c7` / `#92400e` | pendiente, requiere atención, en otro acceso, pausada, kiosco sin conexión  |
| `destructive` | `#fde8e8` / `#991b1b` | rechazado, denegado, fallido, sin salida, inválido                          |
| `secondary`   | `#e6edf7` / `#3f5069` | inactivo, cerrado, finalizado, sin turno, revocado, vencido, omitido, salió |
| `outline`     | borde + texto cuerpo  | identificadores y metadatos: rol, unidad, código, id de llamada             |

En oscuro cada token cambia de tono pero el significado no.

- El «Activo» de un usuario es un interruptor (`role="switch"`), pero se pinta con el
  mismo badge `success`/`secondary` para que no convivan dos verdes distintos.
- Ese interruptor reserva el ancho de su etiqueta más larga («Inactivo») con una
  copia invisible: al alternar el estado cambia el color y el texto, nunca el ancho
  de la columna.
- `secondary` toma los tokens `state-neutral-*`, no `--secondary`: ese último es la
  superficie de botones y chips, y un badge de estado no debe prestarse ese color.
- Los identificadores (rol, código de unidad, tipo de nodo, «8 de 10 usos») van en
  `outline`. Si un chip es un dato y no un estado, no lleva `secondary`.
- `default` (sólido azul) queda para contadores, no para estados.
- Si aparece un estado nuevo, se agrega al mapa antes de escribirlo en el componente.

## Layout

- Shell: `Sidebar` + `SiteHeader` + main.
- Desktop (`lg+`): sidebar visible; mobile: `Sheet`.
- La ruta activa se marca en el sidebar.
- El sidebar filtra por rol/contexto; el contexto de plataforma no muestra items de
  tenant.
- La top bar muestra contexto, tema, ringtone y salida.

## Accesibilidad

Checklist mínimo:

- Navegación completa por teclado.
- Foco visible con `ring` a opacidad completa (mínimo 3:1 contra el fondo).
- Contraste AA en claro y oscuro.
- `aria-label` en icon-only.
- `aria-live`/`role="alert"` para errores y toasts.
- Diálogos: foco entra al abrir, vuelve al cerrar y `Escape` cierra.
- No transmitas información solo por color.

### Contraste verificado (WCAG AA)

Medido sobre los tokens de `src/styles/theme.css` (OKLCH → sRGB → luminancia relativa):

| Par                              | Claro | Oscuro | Mínimo |
| -------------------------------- | ----- | ------ | ------ |
| `foreground` / `background`      | 11.9  | 16.2   | 4.5    |
| `muted-foreground` / `card`      | 5.9   | 7.5    | 4.5    |
| `primary-foreground` / `primary` | 6.9   | 6.9    | 4.5    |
| `accent-foreground` / `accent`   | 8.4   | 9.7    | 4.5    |
| `destructive` / `card`           | 5.6   | 6.0    | 4.5    |
| `success-foreground` / `success` | 5.0   | 6.5    | 4.5    |
| `ring` / `background`            | 4.0   | 6.8    | 3      |

`border` e `input` quedan por debajo de 3:1 y son decorativos: los controles se
identifican por label, placeholder, relleno y anillo de foco. No los uses como única
señal de estado.

## Do / Don't

Do:

- Usá tokens (`bg-card`, `text-muted-foreground`, `border-border`).
- Usá `cn()` para combinar clases.
- Usá `font-mono` para datos técnicos.
- Documentá excepciones en este archivo.

Don't:

- No hardcodees `#111`, `rgb(...)` u `oklch(...)` en componentes.
- No importes fuentes desde Google Fonts.
- No uses `var(--secondary)` ni `var(--border)`; los tokens reales son
  `var(--color-secondary)` y `var(--color-border)`.
- No agregues otra librería de UI.
- No dupliques variantes de botón/badge con clases ad hoc.

## Legacy

`src/App.css` quedó reducido a scrollbar y animaciones. Las variables legacy
(`--bg`, `--surface`, `--green`, `--amber`, etc.) y el import de Google Fonts se
eliminaron. Si encontrás una clase legacy, migrala a tokens/utilidades o documentá la
excepción acá.

## Ayudas contextuales

Los textos de ayuda breves van detrás de un icono de interrogante (`HelpHint`), no
como párrafo permanente.

- `tooltip`: ayuda breve (≤160 caracteres), hover a 500 ms y foco inmediato.
- `popover`: ayuda larga o con enlaces; se abre con clic/Enter.
- Los errores, advertencias, consentimiento y términos siguen visibles.
- El icono es un botón con `aria-label="Ayuda: {tema}"` y área táctil de 24 px.
- Un solo icono por concepto; no se duplica el texto debajo del campo.

Componente: `apps/dashboard/src/components/ui/help-hint.tsx`.

## Mapas

Los mapas del dashboard son dos y comparten motor: el selector de ubicación de
comunidades (`ui/location-picker.tsx`) y la vista previa de sólo lectura del detalle
desplegable (`ui/location-map-preview.tsx`). Ambos se cargan con `React.lazy` para
no pesar en el arranque.

- Motor: MapLibre GL JS con el estilo vectorial de OpenFreeMap
  (`https://tiles.openfreemap.org/styles/positron`), sin clave ni facturación.
- La búsqueda de lugares usa Nominatim con debounce de 600 ms y 3 caracteres mínimo;
  es opcional y nunca bloquea el guardado.
- Al elegir un punto (clic, arrastre o búsqueda) se hace geocodificación inversa con
  Nominatim y se completan **Dirección**, **Municipio**, **Departamento** y **País**
  del formulario; lo que el mapa no informa se deja como estaba. La dirección sale de
  la vía y el número (zoom de edificio) y se omite si el punto cae en una vía sin
  numeración. La ciudad resuelta se anuncia bajo el mapa junto a las coordenadas.
- Los nombres vuelven limpios al formulario: OSM agrega la categoría al asentamiento
  (`Bogotá ciudad`) y `cleanPlaceName` la quita, además de no repetir el municipio
  cuando el departamento ya empieza por él. `placeLabel` compone la etiqueta
  (`Bogotá, Distrito Capital`) que muestran el selector y la tarjeta de clima.
- Sin coordenadas, el mapa arranca en el país ya elegido (zoom de país); al quitar la
  ubicación vuelve a esa vista.
- El mapa escribe latitud y longitud con seis decimales; los inputs numéricos siguen
  visibles y editables, y son el camino accesible.
- Si el mapa no carga, se muestra un aviso sobre el contenedor y el formulario sigue
  funcionando.
- El worker del motor se publica como asset desde `lib/maplibre-worker.ts`
  (`import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'` más
  `setWorkerUrl(workerUrl)`). MapLibre arma la URL del worker en tiempo de ejecución a
  partir de `import.meta.url` del bundle: sin esa publicación, el build de producción
  pedía `/assets/maplibre-gl-worker.mjs` —un archivo que Vite no emite, porque la ruta
  se construye con un template string que no puede analizar— y el mapa nunca cargaba.
  En el servidor de desarrollo no se nota, porque el archivo se sirve junto al paquete:
  el mapa se verifica también sobre `vite preview`, no sólo en desarrollo.
- Atribución obligatoria: `© OpenStreetMap` / OpenFreeMap queda en la esquina del mapa,
  compacta y sin cubrir el punto. No se oculta ni se elimina: es condición de uso de
  los mosaicos. La píldora es la estándar del motor en los dos temas.
- El detalle de comunidad muestra la ubicación guardada al lado de los campos, sin
  rótulo superior ni línea de coordenadas: el mapa ocupa la columna (24 rem × 256 px)
  y las coordenadas quedan en el formulario de edición (y en el `aria-label` del
  mapa). Es de sólo lectura (`interactive: false`), para que abrir una fila no mueva
  el mapa por accidente.
- La vista previa usa el mismo estilo claro del selector (`styles/positron`) en claro
  y en oscuro: la variante oscura del proveedor no deja leer las calles a este tamaño
  y la tarjeta pequeña terminaba siendo una mancha. El selector del formulario usa el
  mismo estilo claro.
- Si la comunidad no tiene coordenadas, el hueco lo ocupa un estado vacío con el
  enlace «Ubicar en el mapa» que abre la edición; mientras carga se reserva el alto
  con un esqueleto.

## Otras apps

- `apps/zima-qr-access` (Expo) no usa Tailwind: su tema vive en `src/theme.ts`
  (`colors`, `spacing`, `radius`, `typography`, `layout`). La tarjeta de día, hora y clima
  del Inicio (`src/components/day-weather-card.tsx`) usa esos tokens, íconos SVG propios
  y ninguna dependencia de UI nueva. Cuando la API envía `location`, la tarjeta muestra la
  ciudad/zona de la comunidad (la misma que se completa desde el mapa) bajo la condición.
