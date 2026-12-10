## MODIFIED Requirements

### Requirement: Scan result

The app SHALL show the authorization details with the destination by levels, the access as
community plus door, and the validity window in two lines.

#### Scenario: Destination

- **WHEN** the scan is authorized
- **THEN** the `Destino` row reads the location path from the level-1 section to the unit
- **AND** it does not include the structure name

#### Scenario: Access

- **WHEN** the scan is authorized
- **THEN** the `Acceso` row reads `Community · Access point`
- **AND** a missing part is omitted instead of leaving a dangling separator

#### Scenario: Validity

- **WHEN** the scan is authorized
- **THEN** the `Vigencia` row reads the start on the first line and the end on the second
- **AND** each line uses `DD/MM/AA · HH:MM`
- **AND** a permanent pass reads `Sin fecha de fin` on the second line
- **AND** the identity check by document reads the validity window the same way

#### Scenario: Authorized

- **WHEN** the scan is authorized
- **THEN** the app shows first name, last name, document, plate if any, `locationPath`, the
  access point name, and the resident who authorized the pass

#### Scenario: Denied

- **WHEN** the scan is denied
- **THEN** the app shows the reason and does not offer Confirm
