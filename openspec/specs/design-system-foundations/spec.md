# design-system-foundations Specification

## Purpose

Define the foundation rules of the dashboard design system: a single source of
visual tokens, light/dark parity, a closed component catalog, the institutional
visual language (badge semantics, table surfaces, the always-light access
screen) and living documentation.
## Requirements
### Requirement: Single source of design tokens

The dashboard SHALL define all visual tokens in one place.

#### Scenario: Color tokens

- **WHEN** a component needs a color
- **THEN** it uses a token such as `background`, `foreground`, `primary`, `secondary`,
  `muted`, `destructive`, `warning`, `border`, `ring`, or `sidebar-*`
- **THEN** it does not hardcode hex/rgb/oklch values in component files

#### Scenario: Corporate palette

- **WHEN** a color token is read in light mode
- **THEN** the page canvas and the surfaces are `#ffffff`, borders are `#cfdbe9`
  and secondary is `#dfe9f8`
- **THEN** primary is `#3157a4`, navy foreground is `#142b59` and body text is
  `#0f172a` with `#55657d` as secondary text
- **THEN** semantic states use soft backgrounds with their own foreground token

#### Scenario: Typography tokens

- **WHEN** a component renders text
- **THEN** UI text uses the `font-sans` token (Inter Variable)
- **THEN** headings use the `font-heading` token (Inter Variable)
- **THEN** technical data uses the `font-mono` token (Geist Mono Variable)

#### Scenario: Radius and spacing

- **WHEN** a component uses rounded corners or spacing
- **THEN** it uses the `--radius-*` and Tailwind spacing scale, not arbitrary values
- **THEN** the base radius is 8px

### Requirement: Dark mode

The dashboard SHALL support light and dark themes with the same token names.

#### Scenario: Dark theme

- **WHEN** the `.dark` class is active
- **THEN** all color tokens have dark values
- **THEN** contrast remains AA

#### Scenario: Theme persistence

- **WHEN** the user changes the theme
- **THEN** the choice persists across reloads

### Requirement: Component catalog

The dashboard SHALL use the documented shadcn/ui component set.

#### Scenario: Allowed components

- **WHEN** a new screen is built
- **THEN** it uses button, input, label, field, select, card, table, tabs, dialog, sheet,
  sidebar, badge, alert, tooltip, separator, or skeleton
- **THEN** new primitives require documentation

#### Scenario: Icons

- **WHEN** an icon is needed
- **THEN** it comes from Remixicon
- **THEN** icon-only buttons include `aria-label`

#### Scenario: Utilities

- **WHEN** class names are composed
- **THEN** the `cn()` helper is used instead of string concatenation

### Requirement: Design system documentation

The project SHALL document the design system.

#### Scenario: Documentation file

- **WHEN** a developer opens `docs/design-system.md`
- **THEN** they find tokens, typography, spacing, components, do/don’t, and examples

#### Scenario: Legacy styles

- **WHEN** legacy classes in `App.css` are found
- **THEN** they are migrated to tokens/utilities or documented as an exception

### Requirement: Corporate visual language

The dashboard SHALL read as a single corporate product surface.

#### Scenario: Pilot screens

- **WHEN** an admin opens Usuarios or Comunidades
- **THEN** tables sit on white surfaces with subtle separators and a light hover
- **THEN** membership and status values render as soft-background badges
- **THEN** the primary action is visually identified as the only filled button

#### Scenario: Table rollout

- **WHEN** any table is rendered (Unidades, Invitaciones, Usuarios, plataforma,
  estructura, accesos, turnos, bitácora o reportes)
- **THEN** it sits inside the same `panel` surface with horizontal scroll
- **THEN** its header uses the `table-head` tokens, uppercase 12 px text and a
  band visibly deeper than the page canvas in both light and dark mode
- **THEN** empty values render as a muted dash and numeric columns align right
- **THEN** an inline status control reserves the width of its longest label, so
  toggling it never reflows the row

#### Scenario: Badge semantics

- **WHEN** a status is shown anywhere in the dashboard
- **THEN** active, open, accepted, granted or valid values use `success`
- **THEN** pending, attention, paused or offline values use `warning`
- **THEN** rejected, denied, failed or invalid values use `destructive`
- **THEN** inactive, closed, finished, revoked or expired values use `secondary`,
  which reads the `state-neutral-*` tokens and not the `--secondary` surface
- **THEN** identifiers and metadata (role, unit, code, call id) use `outline`
- **THEN** the same status uses the same variant on every screen and no state is
  painted with ad-hoc utility classes or a solid `default` badge

#### Scenario: Access screen under a dark system theme

- **WHEN** the operating system asks for dark mode and the visitor opens the access
  screen
- **THEN** the screen keeps its light tokens and `color-scheme: light`
- **THEN** labels, typed text and the caret are the light-theme navy over white
  fields, at least 4.5:1, instead of inheriting the dark foreground or the browser
  `fieldtext` color

#### Scenario: Expanded community detail

- **WHEN** a community row is expanded
- **THEN** the detail is grouped in sections titled General y ubicación,
  Administración y acceso y Estructura
- **THEN** each section title carries a rule below it and a primary accent bar
- **THEN** expansion and collapse behave exactly as before

#### Scenario: Detail hierarchy

- **WHEN** any expandable detail is read (community or organization)
- **THEN** the section title is 15 px semibold in the body foreground with a
  rule below
- **THEN** the field label is 11 px medium, uppercase and muted
- **THEN** the field value is 14 px medium in the body foreground and wraps
  instead of overflowing

#### Scenario: Logo upload

- **WHEN** a community logo is chosen
- **THEN** the control offers a preview area, upload state and error in one block
- **THEN** the accepted formats, size limit and upload behaviour do not change

