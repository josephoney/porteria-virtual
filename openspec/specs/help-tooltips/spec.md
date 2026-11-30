# help-tooltips Specification

## Purpose
TBD - created by archiving change add-help-tooltips. Update Purpose after archive.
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

