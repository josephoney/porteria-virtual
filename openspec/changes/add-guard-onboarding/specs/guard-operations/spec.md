## ADDED Requirements

### Requirement: First login profile completion

The guard app SHALL ask for the minimum profile data on the first login when it is
missing, without blocking the account creation.

#### Scenario: Nombre faltante

- **WHEN** el guardia entra por primera vez y no tiene nombre o apellido
- **THEN** se le pide completarlos antes de operar
- **THEN** no puede continuar hasta guardarlos

#### Scenario: Resto opcional

- **WHEN** el guardia completa el nombre
- **THEN** se le sugiere agregar teléfono, RH, jefe y emergencia
- **THEN** puede posponerlo y continuar

#### Scenario: Después

- **WHEN** el guardia vuelve a entrar
- **THEN** puede completar o corregir su perfil desde su sesión
- **THEN** el admin también puede editarlo desde la edición del usuario
