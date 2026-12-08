# help-tooltips Specification

## Purpose
Contextual help for the dashboard: short explanations live behind a question-mark icon
next to the field label or section title instead of a permanent paragraph, while errors,
warnings, consent and security notices stay visible. Covers the interaction timing,
accessibility (keyboard, touch, screen reader) and the content policy that decides
between tooltip and popover.

## Requirements
### Requirement: Contextual help icon

The platform SHALL render short contextual help behind a question-mark icon next to
the field label or section title, instead of a permanent paragraph.

#### Scenario: Field help

- **WHEN** un campo tiene una ayuda breve
- **THEN** la etiqueta muestra un icono de interrogante
- **THEN** el texto de ayuda no ocupa una línea permanente debajo del campo

#### Scenario: Trigger accesible

- **WHEN** el icono recibe foco o se inspecciona con un lector de pantalla
- **THEN** es un botón con nombre accesible “Ayuda: {tema}”
- **THEN** el contenido se anuncia como descripción del campo

#### Scenario: Portal

- **WHEN** la ayuda se abre dentro de un diálogo o tabla con scroll
- **THEN** se renderiza en un portal y no se recorta

### Requirement: Help interaction timing

The help SHALL open with a short hover delay, immediately on keyboard focus, and
close with `Esc` or blur.

#### Scenario: Hover

- **WHEN** el puntero permanece sobre el icono
- **THEN** el tooltip abre después de 500 ms
- **THEN** permanece abierto mientras el puntero siga sobre el icono o el tooltip

#### Scenario: Focus

- **WHEN** el icono recibe foco por teclado
- **THEN** la ayuda abre de inmediato, sin retardo

#### Scenario: Cierre

- **WHEN** el usuario presiona `Esc`, sale del icono o desenfoca
- **THEN** la ayuda se cierra
- **THEN** el foco vuelve al icono si se cerró con `Esc`

#### Scenario: Táctil

- **WHEN** el usuario toca el icono en una pantalla táctil
- **THEN** la ayuda se abre sin depender de hover
- **THEN** se cierra al tocar fuera o con `Esc`

### Requirement: Help content policy

The platform SHALL keep critical information visible and use the icon only for
contextual help.

#### Scenario: Ayuda breve

- **WHEN** el texto tiene 160 caracteres o menos y no contiene enlaces
- **THEN** se muestra en un tooltip

#### Scenario: Ayuda larga

- **WHEN** el texto supera 160 caracteres o contiene enlaces o listas
- **THEN** el mismo icono abre un popover con el contenido completo
- **THEN** no se fuerza el texto dentro de un tooltip

#### Scenario: Información crítica

- **WHEN** hay un error de validación, una advertencia, consentimiento o términos
- **THEN** el texto permanece visible
- **THEN** no se oculta detrás del icono

#### Scenario: Sin duplicados

- **WHEN** una etiqueta ya tiene ayuda
- **THEN** no queda además el párrafo de ayuda duplicado debajo

### Requirement: Help migration coverage

The first phase SHALL migrate the contextual help of the core admin and auth
forms.

#### Scenario: Cobertura

- **WHEN** se completa la primera fase
- **THEN** autenticación, organización, usuarios, invitaciones, estructura y logo
  usan el mismo patrón de ayuda
- **THEN** los textos críticos identificados en la auditoría siguen visibles
- **THEN** las áreas restantes quedan en un change de rollout aparte

### Requirement: Help accessibility

The help SHALL be usable with keyboard, touch and screen readers.

#### Scenario: Teclado

- **WHEN** el usuario navega con `Tab`
- **THEN** puede enfocar cada icono de ayuda
- **THEN** puede abrirlo y cerrarlo sin usar el mouse

#### Scenario: Área táctil

- **WHEN** el icono se muestra en móvil
- **THEN** su área interactiva es de al menos 24 × 24 px

#### Scenario: Movimiento reducido

- **WHEN** el sistema pide `prefers-reduced-motion`
- **THEN** la ayuda aparece sin animación de entrada

### Requirement: Extended help migration

The rollout SHALL migrate the remaining contextual help areas to the same
`HelpHint` pattern.

#### Scenario: Accesos

- **WHEN** se completa la migración de accesos
- **THEN** las ayudas de GPIO, dirección, estado y puesto de guardia usan el icono

#### Scenario: Residentes y pases

- **WHEN** se completa la migración de residentes y pases
- **THEN** las ayudas de vigencia, usos, acompañantes, recurrencia y autorizador
  usan el icono
- **THEN** las advertencias de seguridad siguen visibles

#### Scenario: Guardia y bitácora

- **WHEN** se completa la migración de guardia y bitácora
- **THEN** las ayudas de turno, acceso y filtros usan el icono

#### Scenario: Plataforma

- **WHEN** se completa la migración de plataforma
- **THEN** las ayudas de retención, estados y alcance usan el icono

### Requirement: Help accessibility verification

The rollout SHALL verify the help behavior with assistive technology and touch.

#### Scenario: Lector de pantalla

- **WHEN** se navega con lector de pantalla
- **THEN** cada icono anuncia su tema y el contenido de ayuda

#### Scenario: Táctil

- **WHEN** se usa una pantalla táctil
- **THEN** el icono abre y cierra la ayuda sin depender de hover

#### Scenario: Regresión visual

- **WHEN** se revisa en claro, oscuro y dentro de diálogos
- **THEN** el icono no se recorta ni tapa el contenido crítico

