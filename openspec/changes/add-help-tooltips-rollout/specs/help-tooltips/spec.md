## ADDED Requirements

### Requirement: Extended help migration

The rollout SHALL migrate the remaining contextual help areas to the same
`HelpHint` pattern.

#### Scenario: Accesos

- **WHEN** se completa la migración de accesos
- **THEN** las ayudas de GPIO, dirección, estado y puesto de guardia usan el icono

#### Scenario: Residentes y pases

- **WHEN** se completa la migración de residentes y pases
- **THEN** las ayudas de vigencia, usos, acompañantes, recurrencia y autorizador
  usan el icono
- **THEN** las advertencias de seguridad siguen visibles

#### Scenario: Guardia y bitácora

- **WHEN** se completa la migración de guardia y bitácora
- **THEN** las ayudas de turno, acceso y filtros usan el icono

#### Scenario: Plataforma

- **WHEN** se completa la migración de plataforma
- **THEN** las ayudas de retención, estados y alcance usan el icono

### Requirement: Help accessibility verification

The rollout SHALL verify the help behavior with assistive technology and touch.

#### Scenario: Lector de pantalla

- **WHEN** se navega con lector de pantalla
- **THEN** cada icono anuncia su tema y el contenido de ayuda

#### Scenario: Táctil

- **WHEN** se usa una pantalla táctil
- **THEN** el icono abre y cierra la ayuda sin depender de hover

#### Scenario: Regresión visual

- **WHEN** se revisa en claro, oscuro y dentro de diálogos
- **THEN** el icono no se recorta ni tapa el contenido crítico
