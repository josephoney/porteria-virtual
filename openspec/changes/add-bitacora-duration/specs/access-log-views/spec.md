## ADDED Requirements

### Requirement: Pass duration in the detail

The bitácora detail SHALL show how long the person stayed, computed from the entry
and exit of the same use.

#### Scenario: Uso cerrado

- **WHEN** el detalle corresponde a una salida con su entrada
- **THEN** «Duración» muestra la diferencia entre la salida y la entrada
- **THEN** se presenta en horas y minutos cuando aplica

#### Scenario: Solo en la salida

- **WHEN** el movimiento es una entrada (o un rechazo, novedad o turno)
- **THEN** «Duración» no se muestra

#### Scenario: Movimiento sin pase

- **WHEN** el movimiento es manual, de turno o un rechazo sin pase
- **THEN** «Duración» muestra `—`

#### Scenario: Ubicación

- **WHEN** se muestra la sección Acceso
- **THEN** «Duración» aparece al frente de «Acción»
