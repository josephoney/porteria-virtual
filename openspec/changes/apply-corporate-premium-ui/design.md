# Diseño: sistema visual Corporate Premium

## 1. Auditoría (fase 1)

- El dashboard ya está sobre Tailwind 4 + shadcn con tokens en
  `src/styles/theme.css` y `check-theme.mjs` impide colores crudos fuera de ese
  archivo. No hace falta introducir otra capa: el cambio es de valores.
- `index.css` mapea los tokens a utilidades (`bg-card`, `text-muted-foreground`,
  `border-border`, `font-heading`), así que cambiar `theme.css` repercutiría en
  toda la plataforma. Por eso el alcance se valida primero en dos pantallas.
- Fuentes: Geist Variable / Geist Mono Variable autoalojadas con Fontsource.
- El secundario actual es ámbar y se usa en badges y acentos; el encabezado del
  panel y la tabla usan `bg-card` gris verdoso. Ese es el ruido visual a corregir.
- Superficie de sidebar y login usan `--brand-*` (navy oscuro). Se conservan: ya
  están alineadas con la identidad azul marino.

## 2. Paleta y mapeo de tokens (fase 2)

Revisión tras la primera pasada visual: todo se leía igual y demasiado gris. La
versión final, **Corporate Contrast**, tiñe los fondos de azul, sube el texto a navy
y agrega tokens de estado para que los badges resalten sin inventar colores sueltos.

| Token                        | Claro                                                 | Oscuro                                                |
| ---------------------------- | ----------------------------------------------------- | ----------------------------------------------------- |
| `--background`               | `#e9eff7`                                             | `#081222`                                             |
| `--foreground`               | `#142b59`                                             | `#e9eefb`                                             |
| `--card` / `--popover`       | `#ffffff`                                             | `#101f36`                                             |
| `--primary`                  | `#3157a4`                                             | `#6f9bf0`                                             |
| `--primary-foreground`       | `#ffffff`                                             | `#061020`                                             |
| `--secondary`                | `#dfe9f8`                                             | `#17283f`                                             |
| `--secondary-foreground`     | `#142b59`                                             | `#dbe6fa`                                             |
| `--muted`                    | `#e3ebf6`                                             | `#16243c`                                             |
| `--muted-foreground`         | `#55657d`                                             | `#9fb0c8`                                             |
| `--accent`                   | `#d3e3f9`                                             | `#1c3252`                                             |
| `--accent-foreground`        | `#123a7a`                                             | `#cfe0fb`                                             |
| `--border` / `--input`       | `#cfdcec` / `#b9cbe2`                                 | `#263a58` / `#32496b`                                 |
| `--ring`                     | `#3478b9`                                             | `#6f9bf0`                                             |
| `--destructive`              | `#c62828`                                             | `#f87171`                                             |
| `--warning` / `--warning-bg` | `#d97706` / `#fef3c7`                                 | `#f59e0b` / `#3a2c10`                                 |
| `--success`                  | `#15803d`                                             | `#22c55e`                                             |
| `--chart-1..5`               | `#142b59`, `#3157a4`, `#3478b9`, `#0e8f9e`, `#6d5bd0` | `#7ea6ff`, `#6f9bf0`, `#5eb1f0`, `#2dd4bf`, `#a78bfa` |
| `--radius`                   | `0.5rem`                                              | `0.5rem`                                              |

- Tokens de estado para badges y avisos: `state-info-*`, `state-success-*`,
  `state-warning-*`, `state-danger-*`, `state-neutral-*` (fondo suave + texto del
  mismo tono). Las variantes de `Badge` los consumen; ninguna pantalla inventa colores.
- `#3478b9` pasa a ser el anillo de foco y `chart-3`; los gráficos suman teal y violeta
  para no repetir azules.
- Contraste verificado: principal 11.9:1 en claro y 16.2:1 en oscuro; secundario
  5.9:1 / 7.5:1; blanco sobre primario 6.9:1 en ambos; anillo 4.0:1 sobre el fondo.
  Todo AA para texto normal, AAA para títulos.

## 3. Elementos que resaltan

- Fondo azul tinta contra tarjetas blancas: cada bloque se separa sin sombras.
- `secondary` y `accent` son azules, no grises: botones secundarios, hover de fila y
  selección se leen como parte de la marca.
- Encabezado de tabla con token propio `table-head` (12 px, semibold, mayúsculas,
  opaco para sticky) y filas dentro de `panel` blanco sobre el canvas.
- Badges de estado con color propio (info, éxito, advertencia, peligro, neutral) en
  lugar de gris sobre gris; los activos van en verde suave (`state-success-*`).
- Columnas numéricas a la derecha con `tabular-nums` y vacíos en `—` atenuado.
- El panel desplegable de fila agrupa campos por sección (general/ubicación,
  administración/acceso, estructura) y usa `bg-muted/60` + `shadow-sm` para
  separarse del canvas.
- El navy es el color del texto: la plataforma deja de verse gris azulada.

## 4. Tipografía

- `@fontsource-variable/inter` autoalojada, importada en `index.css` igual que
  Geist; sin Google Fonts.
- `--font-ui` y `--font-heading-font` pasan a `'Inter Variable'`. Geist Mono se
  mantiene en `--font-code` para IDs, códigos y timestamps.
- Jerarquía sin cambios de tamaño: la escala actual (`text-sm`, `text-2xl`…)
  queda; el cambio es de familia y pesos.

## 5. Pantallas piloto (fase 3)

- **Usuarios**: la tabla ya usa superficies y badges del sistema; con los tokens
  nuevos gana encabezado blanco, separadores `#e2e8f0` y hover gris suave. No se
  toca estructura ni columnas.
- **Comunidades**: mismo efecto en la tabla. El panel desplegable ya está en dos
  columnas con etiquetas pequeñas y valores semibold; se ajustan superficies
  (blanco sobre `bg-muted/40`), separación entre bloques y badges para que lea
  como detalle de producto y no como formulario.
- **Carga de logo**: el componente pasa a zona de arrastre punteada con vista
  previa de 96 px, estados (sin logo, con logo, subiendo), ayuda y error en el
  mismo bloque. La API `onSelect(file)` no cambia.

## 6. Extensión (fase 4)

No se incluye en este cambio: primero se revisan Usuarios y Comunidades. Cuando
la dirección visual se valide, el resto de las pantallas hereda los tokens sin
trabajo adicional, salvo ajustes puntuales de densidad.

## 7. Verificación y reversión

- `pnpm --filter @porteria/dashboard check:theme`, `exec tsc -b`, `build` y
  `eslint`.
- Capturas de Usuarios y Comunidades en claro y oscuro para revisar contraste,
  proporciones y jerarquía.
- Todo el trabajo vive en la rama `feat/ui-corporate-premium`: revertir es no
  fusionarla. Nada de lógica, API ni permisos se modifica, así que el riesgo es
  exclusivamente visual.
