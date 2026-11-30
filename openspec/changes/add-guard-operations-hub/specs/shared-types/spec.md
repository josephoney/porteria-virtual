## ADDED Requirements

### Requirement: Guard operations DTOs

The shared types SHALL describe the guard roster, guard profile and shift history.

#### Scenario: Roster

- **WHEN** se expone el roster
- **THEN** cada fila incluye `personId`, `personName`, `assigned`, `onShift`,
  `atThisAccess`, `startedAt`, `endedAt`, `shiftId` y `otherAccessName`

#### Scenario: Perfil

- **WHEN** se expone el perfil
- **THEN** incluye `documentNumber`, `phone`, `bloodType`, `supervisorName`,
  `supervisorPhone`, `emergencyContactName` y `emergencyContactPhone`

#### Scenario: Histórico

- **WHEN** se expone un turno histórico
- **THEN** incluye `startedAt`, `endedAt`, `durationSeconds`, `status`, `reason`,
  `accessPointName` y `closedByName`

#### Scenario: Exportación

- **WHEN** se solicita la exportación
- **THEN** el formato es `csv` o `pdf`
- **THEN** se respetan los filtros del histórico
