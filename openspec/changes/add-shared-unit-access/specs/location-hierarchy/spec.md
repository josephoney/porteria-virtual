## ADDED Requirements

### Requirement: Shared usage kind

The location hierarchy SHALL expose a `usageKind` for every unit and SHALL only allow
`shared` on leaf units.

#### Scenario: Lectura del árbol

- **WHEN** se listan los nodos de una estructura
- **THEN** cada nodo incluye `usageKind` (`private` por defecto)
- **THEN** el esquema puede mostrarlo como distintivo

#### Scenario: Alta con uso común

- **WHEN** se crea una unidad hoja con `usageKind = 'shared'`
- **THEN** se guarda como zona común
- **THEN** no se le pueden asignar residentes

#### Scenario: Invitaciones

- **WHEN** se intenta invitar a un residente a una unidad común
- **THEN** la respuesta es `400` con `code = shared_unit_cannot_host_residents`

#### Scenario: Conteos

- **WHEN** se cuenta el total de viviendas de una comunidad
- **THEN** las unidades comunes no se cuentan como viviendas
