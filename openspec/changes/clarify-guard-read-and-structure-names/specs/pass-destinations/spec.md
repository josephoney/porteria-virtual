## MODIFIED Requirements

### Requirement: Destination appears in pass reads

Every pass read SHALL expose the resolved destination.

#### Scenario: Pass list payload

- **WHEN** `GET /api/passes` is called
- **THEN** each item includes `destination` with `id`, `name`, `path`, and `kind`
- **THEN** `kind` is `home` or `common_area`

#### Scenario: Guard scan

- **WHEN** a guard scans a pass
- **THEN** the scan response shows the destination path from the level-1 section to the unit
- **AND** the path never starts with the structure name, because a community has only one
- **AND** the response includes the community name so the access point can be read with it
- **AND** the bitácora entry stores the destination name and kind

#### Scenario: Historical destination

- **WHEN** a pass references a node that was later archived
- **THEN** the pass keeps rendering the name and path
- **AND** no pass is deleted or hidden
