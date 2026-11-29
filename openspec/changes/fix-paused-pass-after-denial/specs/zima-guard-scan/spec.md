## ADDED Requirements

### Requirement: Paused pass on scan

The guard app SHALL show a denied result with a clear reason when the scanned pass is paused.

#### Scenario: Escaneo de un pase pausado

- **WHEN** el guardia escanea el QR de un pase pausado
- **THEN** la pantalla de decisión muestra el resultado denegado
- **THEN** el motivo dice que el residente debe reactivar el QR
- **THEN** no se ofrece confirmar el ingreso

#### Scenario: Reintento tras reactivar

- **WHEN** el residente reactiva el pase y el guardia vuelve a escanear
- **THEN** el escaneo se evalúa con las reglas normales
