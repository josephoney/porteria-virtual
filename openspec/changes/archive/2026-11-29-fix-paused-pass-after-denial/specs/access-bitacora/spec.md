## ADDED Requirements

### Requirement: Paused reason in the log

The access log SHALL record the paused denial with its reason.

#### Scenario: Entrada denegada por pausa

- **WHEN** un escaneo se deniega porque el pase está pausado
- **THEN** la bitácora guarda `scan_denied` con `reason = pass_paused`
- **THEN** la vista muestra el motivo legible
