## ADDED Requirements

### Requirement: Shared unit management

The dashboard SHALL let administrators mark a node without children as shared and manage
its scope and restrictions.

#### Scenario: Marcar uso común

- **WHEN** el administrador crea o edita un nodo sin hijos
- **THEN** ve la casilla "Uso común"
- **THEN** al marcarla desaparecen las acciones de residentes e invitaciones

#### Scenario: Nodo con hijos

- **WHEN** el nodo tiene hijos
- **THEN** la casilla "Uso común" no se ofrece

#### Scenario: Distintivo en el esquema

- **WHEN** una unidad es de uso común
- **THEN** el esquema la muestra con el distintivo "Común"
- **THEN** el distintivo usa un color propio de la paleta

#### Scenario: Panel de alcance

- **WHEN** el administrador abre una unidad común
- **THEN** ve las reglas de alcance actuales
- **THEN** puede agregar ramas incluidas o excluidas y guardar

#### Scenario: Panel de restricciones

- **WHEN** el administrador abre las restricciones
- **THEN** ve las activas con motivo y vigencia
- **THEN** puede crear una nueva o revocar una existente

#### Scenario: Restricción visible

- **WHEN** un residente restringido abre el formulario de pase
- **THEN** la zona común aparece deshabilitada
- **THEN** se muestra el motivo y la fecha de vencimiento si existe
