## ADDED Requirements

### Requirement: Guard operations DTOs

The shared types SHALL describe the guard roster, guard profile and shift history.

#### Scenario: Roster

- **WHEN** se expone el roster
- **THEN** cada fila incluye `personId`, `personName`, `assigned`, `onShift`,
  `atThisAccess`, `startedAt`, `shiftId` y `relief`

#### Scenario: Perfil

- **WHEN** se expone el perfil
- **THEN** incluye `documentNumber`, `phone`, `bloodType`, `supervisorName`,
  `supervisorPhone`, `emergencyContactName` y `emergencyContactPhone`

#### Scenario: Histórico

- **WHEN** se expone un turno histórico
- **THEN** incluye `startedAt`, `endedAt`, `durationSeconds`, `status`, `reason`,
  `accessPointName` y `closedByName`
