## ADDED Requirements

### Requirement: Paused columns

The database SHALL store when and why a pass QR was paused.

#### Scenario: Columnas

- **WHEN** se aplica la migración
- **THEN** `access_passes` tiene `qr_paused_at` y `qr_paused_reason`
- **THEN** ambos son nulos para los pases existentes

#### Scenario: Valores

- **WHEN** el residente reactiva el pase
- **THEN** ambos vuelven a nulo
