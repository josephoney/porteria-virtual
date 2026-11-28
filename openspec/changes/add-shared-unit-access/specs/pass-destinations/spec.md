## ADDED Requirements

### Requirement: Shared destinations

The destination list SHALL include the shared units available to the member.

#### Scenario: Zonas comunes disponibles

- **WHEN** un residente consulta los destinos de un pase
- **THEN** ve las unidades comunes dentro de su alcance efectivo
- **THEN** se distinguen de las viviendas con `usageKind = 'shared'`

#### Scenario: Restringido

- **WHEN** el residente tiene una restricción activa
- **THEN** la zona común aparece marcada como no disponible con el motivo
- **THEN** no puede emitir el pase hacia ella

#### Scenario: Fuera de alcance

- **WHEN** una zona común no está en el alcance del residente
- **THEN** no aparece en su lista de destinos

#### Scenario: Emisión

- **WHEN** se emite un pase hacia una unidad común
- **THEN** se validan alcance y restricciones antes de crearlo
- **THEN** el pase queda asociado a la zona común como destino
