## MODIFIED Requirements

### Requirement: Create user

The admin SHALL be able to create new users via a form.

#### Scenario: Create user form

- **WHEN** the admin clicks "Nuevo Usuario"
- **THEN** a form appears with fields: Correo, Nombre (opcional), Apellido (opcional),
  Documento (opcional), Teléfono (opcional), Rol, Comunidades y, para los roles que viven en
  una unidad, Unidad
- **THEN** on submit, POST /api/users is called with the JWT token

#### Scenario: Names are optional

- **WHEN** the admin submits only correo, rol y comunidades
- **THEN** the account is created and the API derives the display name from the email
- **THEN** a guard completes name and surname on the first login in the app

#### Scenario: Community and unit by role

- **WHEN** the role is community_admin, operator or guard
- **THEN** at least one community is required and no unit selector is shown
- **WHEN** the role is owner, tenant or resident
- **THEN** exactly one community and one unit from that community are required
- **WHEN** more than one community is selected for an occupant role
- **THEN** the form explains that an occupant belongs to a single community instead of sending
  the request

#### Scenario: Create user success

- **WHEN** the API returns 201
- **THEN** the user appears in the table
- **THEN** the form resets

#### Scenario: Create user error

- **WHEN** the API returns 409 (duplicate email)
- **THEN** an error message "El email ya está en uso" is shown
