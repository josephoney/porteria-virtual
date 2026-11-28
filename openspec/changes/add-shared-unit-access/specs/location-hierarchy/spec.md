## ADDED Requirements

### Requirement: Shared usage kind on terminal units

The location hierarchy SHALL expose a `usageKind` for every unit and SHALL only allow
`shared` on nodes without children, at any level.

#### Scenario: Lectura del árbol

- **WHEN** se listan los nodos de una estructura
- **THEN** cada nodo incluye `usageKind` (`private` por defecto)
- **THEN** el esquema puede mostrarlo como distintivo

#### Scenario: Alta con uso común

- **WHEN** se crea un nodo sin hijos con `usageKind = 'shared'`
- **THEN** se guarda como zona común
- **THEN** puede estar en cualquier nivel de la rama
- **THEN** no se le pueden asignar residentes

#### Scenario: Hijos de una zona común

- **WHEN** se intenta crear un nodo hijo bajo una zona común
- **THEN** la respuesta es `400` con `code = shared_unit_cannot_have_children`

#### Scenario: Invitaciones

- **WHEN** se intenta invitar a un residente a una unidad común
- **THEN** la respuesta es `400` con `code = shared_unit_cannot_host_residents`

#### Scenario: Conteos

- **WHEN** se cuenta el total de viviendas de una comunidad
- **THEN** las unidades comunes no se cuentan como viviendas
