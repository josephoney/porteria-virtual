# Design: ayudas contextuales con icono

## Anatomía

```
NIT  (?)        <- etiqueta + icono de ayuda alineados
[ 900123456 ]
```

El icono es un botón pequeño (`RiQuestionLine`) con `aria-label="Ayuda: NIT"`.
El contenido se muestra en un portal para que no lo recorte el contenedor, el
diálogo o una tabla con scroll.

```tsx
<LabelWithHelp htmlFor="org-nit" help="Sin dígito de verificación.">
  NIT
</LabelWithHelp>
```

También se puede usar suelto cuando no hay `Label`:

```tsx
<HelpHint label="Retención de datos" mode="popover">
  Días que se conserva la identidad del visitante...
</HelpHint>
```

## Dos modos, un mismo icono

| Modo | Cuándo | Interacción |
|---|---|---|
| `tooltip` | Ayuda breve, texto plano, ≤ 160 caracteres | Hover con retardo, foco inmediato |
| `popover` | Ayuda larga, con listas o enlaces | Clic/Enter/Espacio; no se abre solo con hover |

El icono siempre es el mismo; cambia el contenedor. Así una explicación larga
como la retención no queda como párrafo permanente ni se mete a la fuerza en un
tooltip ilegible.

## Tiempos e interacción

- **Hover:** abre a los **500 ms**. Es el estándar habitual; 1 s se siente lento.
- **Foco de teclado:** abre de inmediato, sin retardo.
- **Cierre:** 100 ms al salir o al desenfocar.
- **Esc:** cierra y devuelve el foco al icono.
- **Táctil:** tocar el icono abre; tocar fuera o `Esc` cierra.
- **Un solo tooltip abierto** a la vez.
- El contenido permanece mientras el puntero esté sobre el icono o el tooltip.

## Accesibilidad

- Trigger real `<button type="button">`, no un `<span>` con `onMouseEnter`.
- `aria-label="Ayuda: {tema}"` y `aria-describedby` al contenido.
- El tooltip tiene `role="tooltip"`; el popover, `role="dialog"` con título.
- Área táctil mínima de 24 × 24 px (icono visible ~14 px).
- Navegable y descartable con teclado; no se abre solo por hover.
- Contraste según tokens del tema; no se usan colores crudos.
- Respeta `prefers-reduced-motion` (sin animación de entrada).
- El contenido no debe ser la única vía para entender un campo obligatorio ni
  para ver un error.

## Política de contenido

| Contenido | Tratamiento |
|---|---|
| Ejemplo o formato (`+57 300 123 4567`) | Placeholder; no es ayuda |
| Ayuda breve (“Sin dígito de verificación”) | `tooltip` |
| Ayuda larga (retención, alcance, reglas) | `popover` |
| Error de validación | Visible, nunca oculto |
| Advertencia o consecuencia destructiva | Visible |
| Consentimiento, términos y privacidad | Visible |
| Texto de estado vacío o “no hay datos” | Visible |
| Descripción de pantalla (`PageHeader`) | Se mantiene |

No se migran textos que el usuario necesita leer **antes** de actuar o que
explican un riesgo. El icono es para ayuda contextual, no para esconder
información crítica.

## Inventario y migración

Hay ~121 coincidencias de descripciones/ayudas en ~20 archivos; la auditoría
inicial debe clasificarlas en `tooltip`, `popover` o `queda visible`.

| Zona | Ejemplos |
|---|---|
| Autenticación | “Ingresa tus credenciales…”, términos |
| Mi Organización | NIT, teléfono, dirección, representante, retención |
| Usuarios e invitaciones | rol, alcance, correo, reenvío |
| Estructura y unidades | tipo de nivel, profundidad de rama, generación |
| Accesos | GPIO, dirección, puesto del guardia |
| Residentes y pases | vigencia, usos, autorizador, recurrencia |
| Guardia y bitácora | turno, acceso, filtros |
| Plataforma | retención, estados, alcance |

Regla de migración: **un solo icono por concepto**. Si una etiqueta ya tiene
ayuda, no se deja además el párrafo duplicado.

## Casos

| Caso | Comportamiento |
|---|---|
| Campo con error y ayuda | El error sigue visible; la ayuda va al icono |
| Campo deshabilitado | El icono sigue siendo focusable |
| Tooltip dentro de un diálogo | Portal; no se recorta y no cierra el diálogo |
| Tooltip cerca del borde | Cambia de lado automáticamente |
| Varios iconos seguidos | Solo uno abierto; no se solapan |
| Texto con enlace | `popover`, no tooltip |
| Pantalla táctil | Toque abre/cierra; no depende de hover |
| Lector de pantalla | Anuncia etiqueta, ayuda y estado |
| Movimiento reducido | Sin animación |
| Modo oscuro | Tokens del tema, mismo contraste |

## Decisión sobre el retardo

Se adopta **500 ms** para hover y **0 ms** para foco. Es configurable en el
componente (`delayDuration`). Si el equipo prefiere 1 s, se cambia en un solo
lugar sin tocar cada pantalla.

## Fuera de alcance

- Cambiar el texto de las ayudas (solo se reubican).
- Internacionalización.
- Tooltips sobre gráficas o elementos no interactivos.
- Ayudas que requieran video o imágenes.
- Rollout de accesos, residentes, pases, guardia, bitácora y plataforma; queda en
  `add-help-tooltips-rollout`.
