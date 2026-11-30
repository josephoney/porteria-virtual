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
- **THEN** se ven ingresos, salidas, denegaciones y eventos de inicio y fin de turno
- **THEN** los eventos de turno se pueden distinguir del flujo de visitantes

#### Scenario: Histórico intacto

- **WHEN** el admin consulta la bitácora general
- **THEN** sigue viendo el histórico completo, sin el filtro de hoy

### Requirement: Shift history section in Analysis

The Analysis section SHALL include a shift history below the access bitácora.

#### Scenario: Navegación

- **WHEN** el admin abre Análisis
- **THEN** ve «Bitácora de ingresos» y, debajo, «Turnos»
- **THEN** la sección respeta el alcance de la comunidad u organización

#### Scenario: Roles

- **WHEN** un `org_admin` o `community_admin` abre Análisis
- **THEN** puede entrar a «Turnos»
- **WHEN** un guardia u operador intenta entrar
- **THEN** no se le ofrece la sección

#### Scenario: Exportación

- **WHEN** el admin exporta desde la sección de turnos
- **THEN** obtiene CSV o PDF con los filtros activos
