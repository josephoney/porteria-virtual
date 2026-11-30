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

### Requirement: Shift history in Analysis

The shift history SHALL live in the Analysis section, below the access bitácora.

#### Scenario: Ubicación

- **WHEN** un `org_admin` o `community_admin` abre Análisis
- **THEN** ve la sección «Turnos» debajo de «Bitácora de ingresos»
- **THEN** el operador no tiene acceso a esta sección

#### Scenario: Filtros

- **WHEN** el admin abre la sección de turnos
- **THEN** puede filtrar por acceso, guardia, rango de fechas y estado
- **THEN** el rango por defecto es la última semana

#### Scenario: Atribución por entrada

- **WHEN** un turno cruza la medianoche
- **THEN** pertenece al día de su entrada

#### Scenario: Turno abierto

- **WHEN** un turno no tiene salida
- **THEN** aparece como «En curso»
- **THEN** se puede cerrar desde el detalle con la acción de admin existente

#### Scenario: Exportación

- **WHEN** el admin exporta el histórico
- **THEN** puede descargarlo en CSV y en PDF
- **THEN** la exportación respeta los filtros activos
