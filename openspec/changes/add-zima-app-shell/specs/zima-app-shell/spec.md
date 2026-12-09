## ADDED Requirements

### Requirement: Bottom tab navigation per role

The app SHALL navigate through a bottom tab bar whose entries depend on the active role.

#### Scenario: Resident tabs
- **WHEN** a resident signs in
- **THEN** the tab bar shows Inicio, Mi unidad and Accesos
- **THEN** no guard tab is visible

#### Scenario: Guard tabs
- **WHEN** a guard signs in
- **THEN** the tab bar shows Inicio, Turno, Accesos and Comunicación
- **THEN** no resident tab is visible

#### Scenario: Initial tab
- **WHEN** the session starts
- **THEN** the app opens Inicio
- **THEN** the selected tab is visually distinguished and announced to accessibility
  services

#### Scenario: Tab limits
- **WHEN** the shell renders
- **THEN** there are at most four tabs
- **THEN** every tab shows an icon and a visible label

#### Scenario: Returning to the app
- **WHEN** the person returns to the app from the background
- **THEN** the last selected tab is still selected

### Requirement: Header states identity and context

Every tab SHALL show a header with the person and the active context.

#### Scenario: Header content
- **WHEN** any tab renders
- **THEN** the header shows the person's name or greeting
- **THEN** it shows the community and the unit of the active membership
- **THEN** it keeps a place for the notification bell

#### Scenario: Missing unit
- **WHEN** the membership has no unit assigned
- **THEN** the header shows the community and states that the unit is missing
- **THEN** the app does not show an empty separator

### Requirement: Account sheet

The header SHALL open an account sheet with the session actions.

#### Scenario: Open the sheet
- **WHEN** the person taps their initial
- **THEN** the sheet shows the email, the active context and the app version

#### Scenario: Change context
- **WHEN** the person taps "Cambiar de contexto"
- **THEN** the app opens the context selection screen

#### Scenario: Sign out
- **WHEN** the person taps "Cerrar sesión"
- **THEN** the app asks for confirmation with the action named in the button
- **THEN** signing out returns to the login screen

### Requirement: Resident home

The resident home SHALL summarise the state without containing forms.

#### Scenario: Home content
- **WHEN** the resident opens Inicio
- **THEN** the app shows the active pass count and the active passes
- **THEN** it offers a single primary action to create a pass
- **THEN** it does not render the pass form inline

#### Scenario: No active passes
- **WHEN** the resident has no active passes
- **THEN** the app explains what a pass is for and offers one action to create the first one
- **THEN** that action is labelled "Crear pase" and the same action is not repeated above
  the empty state

### Requirement: Resident unit tab

The resident SHALL see their unit and the people in it.

#### Scenario: Unit information
- **WHEN** the resident opens Mi unidad
- **THEN** the app shows the unit, the community and the responsible
- **THEN** it shows the unit members when the API is available

#### Scenario: Invite from the unit
- **WHEN** the resident is the responsible and the API is available
- **THEN** the tab offers to invite a person by email
- **THEN** the pending invitations are listed with their state

#### Scenario: Member view
- **WHEN** the resident is not the responsible
- **THEN** the tab shows the members without management actions
- **THEN** it explains that only the responsible can invite or revoke

#### Scenario: API not available
- **WHEN** the unit members endpoint is not available
- **THEN** the tab still shows the unit and the responsible
- **THEN** it states that invitations will be available later instead of failing

### Requirement: Resident accesses tab

The resident SHALL manage their passes from the Access tab.

#### Scenario: Tab content
- **WHEN** the resident opens Accesos
- **THEN** the app lists the active passes first
- **THEN** it offers the history with filters
- **THEN** it keeps the create action reachable

#### Scenario: After creating a pass
- **WHEN** the resident finishes creating a pass
- **THEN** the app returns to Accesos
- **THEN** the new pass is visible without a manual refresh
