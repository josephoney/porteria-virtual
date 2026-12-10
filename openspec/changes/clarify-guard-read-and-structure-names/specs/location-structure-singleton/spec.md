## ADDED Requirements

### Requirement: Structure name stays internal

The structure name SHALL stay internal: a community has one structure, so its name adds no location
information and MUST NOT appear in the interface or in the destination paths.

#### Scenario: Units workspace header

- **WHEN** an administrator opens the units workspace for a community with a structure
- **THEN** the header shows the level names and the level count
- **AND** it does not show the structure name

#### Scenario: Destination paths

- **WHEN** a path is built for the guard scan, the bitácora or an invitation
- **THEN** it starts at the level-1 node and ends at the unit or destination node
- **AND** it never includes the structure name
