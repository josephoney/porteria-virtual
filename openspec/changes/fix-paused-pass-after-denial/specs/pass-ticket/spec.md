## ADDED Requirements

### Requirement: Pass pauses after a denied entry

The system SHALL pause the QR of a pass when a guard denies its entry.

#### Scenario: Denegación de entrada

- **WHEN** el guardia deniega una entrada
- **THEN** el pase queda con `qr_paused_at`
- **THEN** el escaneo y la bitácora conservan el motivo de la denegación

#### Scenario: Nuevo escaneo

- **WHEN** se escanea el QR de un pase pausado para entrar
- **THEN** la respuesta es denegada con `pass_paused`
- **THEN** se escribe una entrada `scan_denied` en la bitácora

#### Scenario: Denegación de salida

- **WHEN** el guardia deniega una salida
- **THEN** el pase no se pausa

### Requirement: Reactivation

The system SHALL let the resident reactivate a paused pass.

#### Scenario: Reactivar

- **WHEN** el residente pulsa reactivar sobre un pase pausado
- **THEN** `qr_paused_at` y `qr_paused_reason` quedan vacíos
- **THEN** el ticket vuelve al estado que corresponda por sus datos
- **THEN** el siguiente escaneo se evalúa con las reglas normales

#### Scenario: Rotación del token

- **WHEN** el QR rota automáticamente mientras el pase está pausado
- **THEN** la pausa se mantiene

#### Scenario: Solo el dueño

- **WHEN** otra persona intenta reactivar el pase
- **THEN** la respuesta es `403` o `404`
