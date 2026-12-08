# zima-mobile-auth Specification

## Purpose
Autenticación móvil de la app Zima QR Access: login con email y contraseña, selección de
contexto cuando hay varias membresías, home por rol, persistencia de sesión con refresh y
cierre de sesión con revocación del token.

## Requirements
### Requirement: Brand logo on auth screens

The authentication screens SHALL show the brand logo instead of the placeholder mark.

El logo es la marca de Zima Seguridad y reemplaza el cuadrado con la letra "Z" que
ocupaba el encabezado de la pantalla de acceso.

#### Scenario: Login shows the logo

- **WHEN** the login screen loads
- **THEN** it shows the Zima logo above the form
- **AND** the placeholder square with the letter "Z" is no longer rendered

#### Scenario: Logo keeps its proportions

- **WHEN** the logo renders on a narrow screen such as a 320 px wide device
- **THEN** its width fits the viewport without horizontal scroll
- **AND** the 2.8:1 ratio of the source artwork is preserved
- **AND** the logo is not stretched, cropped, or rotated

#### Scenario: Logo is legible on the dark theme

- **WHEN** the login screen renders on the app background `#0B1220`
- **THEN** the logo is drawn in white
- **AND** it keeps contrast with the background

#### Scenario: Logo has an accessible name

- **WHEN** a screen reader focuses the login screen
- **THEN** the logo is announced as "Zima Seguridad"
- **AND** the logo is not announced as a button or an interactive element

#### Scenario: Context selection keeps the brand

- **WHEN** a user with more than one membership reaches the context selection screen
- **THEN** that screen shows the same logo
- **AND** the selection itself is unchanged

### Requirement: Mobile login

The app SHALL authenticate users with email and password.

#### Scenario: Successful login

- **WHEN** the user submits valid credentials
- **THEN** the app stores the access and refresh tokens in SecureStore
- **THEN** the user proceeds to context selection or to their role home

#### Scenario: Invalid credentials

- **WHEN** the API returns 401
- **THEN** the app shows a generic invalid-credentials message

### Requirement: Context selection

The app SHALL support users with multiple memberships.

#### Scenario: Multiple memberships

- **WHEN** login returns `requiresContextSelection`
- **THEN** the app lists the memberships with role and community
- **THEN** the user selects one and calls `/api/auth/context`

#### Scenario: Single membership

- **WHEN** login returns tokens directly
- **THEN** the app enters the role home

### Requirement: Role-based home

The app SHALL show the resident or guard experience based on the active membership.

#### Scenario: Resident membership

- **WHEN** the active role is `owner`, `tenant`, or `resident`
- **THEN** the app shows the resident home

#### Scenario: Guard membership

- **WHEN** the active role is `guard`
- **THEN** the app shows the scanner as the primary screen

#### Scenario: Operator membership

- **WHEN** the active role is `operator`
- **THEN** the app shows the no-mode notice
- **THEN** the app does not show the scanner

#### Scenario: Community admin membership

- **WHEN** the active role is `community_admin`
- **THEN** the app shows a notice to use the dashboard
- **THEN** the app does not show the scanner

#### Scenario: Mixed memberships

- **WHEN** the user has both resident and guard memberships
- **THEN** the app allows switching mode from the profile/context selector

### Requirement: Session persistence

The app SHALL restore the session on launch and refresh expired tokens.

#### Scenario: Valid refresh token

- **WHEN** the app starts with a stored refresh token
- **THEN** it refreshes the session and restores the active context

#### Scenario: Invalid refresh token

- **WHEN** refresh fails
- **THEN** the app clears SecureStore and shows the login screen

### Requirement: Logout

The app SHALL revoke the refresh token and clear local state.

#### Scenario: Logout

- **WHEN** the user logs out
- **THEN** the app calls `/api/auth/logout`
- **THEN** it clears SecureStore and returns to login

