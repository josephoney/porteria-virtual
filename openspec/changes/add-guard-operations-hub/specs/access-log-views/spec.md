## ADDED Requirements

### Requirement: Daily guard bitácora

The guard operations view SHALL show the access point's bitácora for the current
local day, resetting at midnight.

#### Scenario: Día local

- **WHEN** se abre la bitácora del guardia
- **THEN** se consultan los movimientos del acceso entre 00:00 y 23:59:59 de la
  zona horaria de la comunidad
- **THEN** los movimientos de días anteriores no aparecen

#### Scenario: Reinicio diario

- **WHEN** cambia el día local
- **THEN** la vista vuelve a consultar y arranca el nuevo día

#### Scenario: Contenido

- **WHEN** hay movimientos
- **THEN** se ven ingresos, salidas y denegaciones del acceso
- **THEN** los eventos de turno se consultan en la pestaña de turnos, no aquí

#### Scenario: Histórico intacto

- **WHEN** el admin consulta la bitácora general
- **THEN** sigue viendo el histórico completo, sin el filtro de hoy
