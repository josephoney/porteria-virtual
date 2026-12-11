# Tareas: sistema visual Corporate Premium

## 1. Tokens y tipografía

- [x] 1.1 Reemplazar la paleta de `:root` y `.dark` en `theme.css` por la tabla de
      tokens del diseño; radio base 8 px.
- [x] 1.2 Agregar `@fontsource-variable/inter`, importarlo en `index.css` y cambiar
      `--font-ui`/`--font-heading-font`; conservar Geist Mono.
- [x] 1.3 `check:theme` sin violaciones y contraste AA verificado.
- [x] 1.4 Revisión de contraste: fondo con tinte azul, texto navy, secundario y
      acento azules, tokens `state-*` para badges y gráficos con teal/violeta;
      `success` claro corregido a `#15803d` para alcanzar AA sobre blanco.

## 2. Pilotos

- [x] 2.1 Revisar Usuarios: encabezado, filas, hover, badges y acciones.
- [x] 2.2 Revisar Comunidades: tabla y panel desplegable (superficies, jerarquía
      etiqueta/valor, badges, espaciado) sin tocar la expansión.
- [x] 2.3 Rediseñar la carga de logo como zona de arrastre con vista previa y
      estados, manteniendo la misma API.
- [x] 2.4 Tablas dentro de `panel` con header tokenizado (`table-head`), hover
      `secondary/40`, numéricos a la derecha con `tabular-nums` y vacíos atenuados.
- [x] 2.5 Panel desplegable de Comunidades agrupado en general/ubicación,
      administración/acceso y estructura, con mayor contraste contra el canvas.
- [x] 2.6 Extender el mismo envoltorio (`panel overflow-x-auto`), header
      tokenizado y vacíos atenuados a todas las tablas: Unidades, Invitaciones
      (alta masiva y plataforma), Usuarios, Organizaciones/Comunidades de
      plataforma, Accesos, turnos, bitácora y reportes.
- [x] 2.7 Unificar badges por significado en toda la plataforma: `success` para lo
      activo/concedido, `warning` para lo pendiente, `destructive` para lo
      rechazado, `secondary` (tokens `state-neutral-*`) para lo cerrado o vencido y
      `outline` para identificadores; sin clases ad-hoc ni `default` sólido.
- [x] 2.8 Profundizar `table-head` en light y dark para que la cabecera sea una
      banda propia frente al canvas sin perder contraste con el texto.
- [x] 2.9 Rehacer la jerarquía de los detalles desplegables con `DetailSection`
      (regla bajo el título y barra de acento, etiquetas de 11 px y valores de
      14 px) en Comunidades y en el detalle de organización de plataforma.
- [x] 2.10 Reservar en el interruptor Activo/Inactivo de Usuarios el ancho de la
      etiqueta más larga, para que la columna no se mueva al alternar el estado.
- [x] 2.11 Dejar la pantalla de acceso fuera del tema oscuro: `.auth-shell` usa los
      tokens claros con `color-scheme: light` y los campos fijan `color` y
      `caret-color`, porque en Chrome móvil con modo oscuro el texto quedaba
      blanco sobre blanco.

## 3. Documentación y cierre

- [x] 3.1 Actualizar `docs/design-system.md` y `docs/theme-system.md` con la paleta
      y la tipografía.
- [x] 3.2 Pasar `check:theme`, `tsc -b`, `build` y `eslint`.
- [x] 3.3 Capturar Usuarios y Comunidades en claro y oscuro y entregar el resumen
      de archivos, componentes y decisiones. Verificado en navegador con estilos
      calculados: «Activo» y «Activa» idénticos (`rgb(220,252,231)` /
      `rgb(22,101,52)`), neutros `#e6edf7`/`#3f5069` en claro y `#1a2a44`/`#c3cfdf`
      en oscuro, identificadores en `outline`. También se midió el cambio
      Activo↔Inactivo (botón y columna sin variación) y el login con tema oscuro
      forzado (texto `#0a2350` sobre blanco, 15.34:1).
- [x] 3.4 `openspec validate apply-corporate-premium-ui --strict`.
- [x] 3.5 Probar paletas de canvas (azul claro, blanco, gris 90 %) con un selector
      temporal, fijar el **blanco** como definitivo y retirar el selector, sus
      variantes y su persistencia.
