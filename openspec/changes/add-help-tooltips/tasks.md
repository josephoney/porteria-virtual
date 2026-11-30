# Tasks: ayudas contextuales con icono

## 1. Componente

- [x] 1.1 Crear `HelpHint` con icono, etiqueta accesible y tooltip (500 ms hover, foco inmediato).
- [x] 1.2 Agregar el modo `popover` para ayudas largas o con enlaces.
- [x] 1.3 Portal, colisiones de borde, cierre con `Esc` y retorno de foco.
- [x] 1.4 Variante `LabelWithHelp` para etiquetas de formulario.
- [x] 1.5 Respetar `prefers-reduced-motion` y el área táctil de 24 px.

## 2. Auditoría

- [x] 2.1 Clasificar las ~121 coincidencias de ayuda en tooltip, popover o visible.
- [x] 2.2 Marcar errores, advertencias, consentimiento y términos que no se migran.
- [x] 2.3 Detectar ayudas duplicadas por etiqueta.

## 3. Migración por área

- [x] 3.1 Autenticación (login, invitación, recuperación).
- [x] 3.2 Mi Organización y representante legal.
- [x] 3.3 Usuarios e invitaciones.
- [x] 3.4 Estructura y unidades.
- [ ] 3.5 Accesos y puestos de guardia.
- [ ] 3.6 Residentes, pases y autorizaciones.
- [ ] 3.7 Guardia, bitácora y turnos.
- [ ] 3.8 Plataforma y administración.

## 4. Validación

- [x] 4.1 Teclado: `Tab`, apertura, `Esc` y retorno de foco.
- [ ] 4.2 Lector de pantalla: nombre, descripción y estado.
- [ ] 4.3 Táctil en móvil.
- [ ] 4.4 Regresión visual en claro/oscuro y dentro de diálogos.
- [x] 4.5 `tsc`, `eslint`, `check:theme` y `openspec validate --strict`.
- [x] 4.6 Documentar el patrón en `docs/design-system.md`.
