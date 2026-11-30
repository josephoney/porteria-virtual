## ADDED Requirements

### Requirement: Daily roster attribution

The shift model SHALL support the daily roster of an access point.

#### Scenario: Turno del día

- **WHEN** se consulta el roster de un acceso para una fecha local
- **THEN** se incluyen los turnos cuyo inicio cae en esa fecha
- **THEN** un turno abierto de un día anterior sigue apareciendo como activo

#### Scenario: Cambio de acceso

- **WHEN** un turno cambió de acceso a mitad de jornada
- **THEN** cada acceso ve su segmento
- **THEN** el acceso anterior lo muestra como «En otro acceso»

### Requirement: Shift history filters

The shift history SHALL be filterable by access point, guard and date range.

#### Scenario: Filtros

- **WHEN** el admin abre la pestaña de turnos
- **THEN** puede filtrar por acceso, guardia y rango de fechas
- **THEN** el rango por defecto es la última semana

#### Scenario: Atribución por entrada

- **WHEN** un turno cruza la medianoche
- **THEN** pertenece al día de su entrada

#### Scenario: Turno abierto

- **WHEN** un turno no tiene salida
- **THEN** aparece como «En curso»
- **THEN** se puede cerrar desde el detalle con la acción de admin existente
