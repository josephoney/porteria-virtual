## ADDED Requirements

### Requirement: Progressive pass form

The pass form SHALL show the required fields first and keep the optional configuration
collapsed.

#### Scenario: Default form
- **WHEN** the resident opens the pass form
- **THEN** the app shows the visitor fields, the validity selector and the summary
- **THEN** companions, vehicle, schedule, uses and PIN are inside a closed block
- **AND** the screen does not repeat the title already shown by the navigation header

#### Scenario: Visitor fields
- **WHEN** the resident reads the visitor card
- **THEN** each field shows its label once
- **THEN** no placeholder repeats the label of its field
- **AND** the explanation of the card is available from its "?"

#### Scenario: Advanced block
- **WHEN** the resident opens the advanced block
- **THEN** the optional fields appear without leaving the form
- **AND** closing it keeps the values already entered

#### Scenario: Configured summary
- **WHEN** the advanced block has values and is closed
- **THEN** its header names what is configured, for example "Vehículo ABC123 · 2 usos"

#### Scenario: Error inside the advanced block
- **WHEN** the form fails validation on a field inside the advanced block
- **THEN** the app opens the block and shows the error next to that field
- **AND** the summary keeps the phrase that describes the pass

#### Scenario: Summary before creating
- **WHEN** the resident reviews the form
- **THEN** the summary states the validity, the schedule and the uses in one sentence
- **AND** "Crear y compartir" stays reachable without dismissing the keyboard
