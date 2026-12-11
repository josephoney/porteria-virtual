## ADDED Requirements

### Requirement: Map engine ships with the deployed build

The community maps SHALL work on the deployed dashboard and not only on the
development server.

#### Scenario: Map loads from the production bundle

- **WHEN** an admin opens a community dialog on the deployed dashboard
- **THEN** the map renders its streets, zoom controls and marker
- **THEN** the engine worker is served by the same bundle, so the map never stays
  on `Cargando mapa…` nor reports that it could not load

#### Scenario: Missing worker is a build defect

- **WHEN** a build of the dashboard is produced
- **THEN** the emitted assets include the map engine worker
- **THEN** reviewing only the development server is not enough to consider the
  map verified
