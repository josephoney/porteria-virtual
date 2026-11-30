# structure-workspace Specification

## Purpose
TBD - created by archiving change nested-units-workspace. Update Purpose after archive.
## Requirements
### Requirement: Collapsible structure table

The structure dialog SHALL render the location tree as a collapsible table instead of cards.

#### Scenario: Initial state

- **WHEN** the dialog opens for a community with three levels
- **THEN** the rows for the first level are visible
- **THEN** deeper levels are collapsed

#### Scenario: Expand a level

- **WHEN** the user activates a first-level row
- **THEN** its second-level rows are shown indented
- **THEN** the row exposes its expanded state to assistive technology

#### Scenario: Deep nesting

- **WHEN** the user expands a second-level row
- **THEN** its third-level rows are shown

#### Scenario: Large structures

- **WHEN** the structure has many nodes
- **THEN** the table scrolls inside the dialog
- **THEN** the dialog header and the structure actions stay reachable

### Requirement: Read-only nodes

The structure dialog SHALL NOT create, rename, archive or delete nodes.

#### Scenario: No mutation actions

- **WHEN** the dialog is open
- **THEN** node rows show no edit, archive or delete actions
- **THEN** there is no add-node row

#### Scenario: Where to edit

- **WHEN** the dialog explains where nodes are managed
- **THEN** it points to the Unidades workspace

### Requirement: Structure definition

The dialog SHALL allow editing the structure definition while keeping the node tree read-only.

#### Scenario: Edit structure

- **WHEN** the user activates "Editar estructura"
- **THEN** a form opens with the level count and the level names
- **THEN** saving updates the definition
- **THEN** the table is re-rendered with the new names

#### Scenario: Level count reduction

- **WHEN** the user reduces the level count while nodes exist at the removed level
- **THEN** the API rejects the change or the UI prevents it
- **THEN** the user sees an explanation instead of a silent failure

### Requirement: Structure actions

The dialog SHALL expose the actions that belong to the definition, not to the nodes.

#### Scenario: Actions available

- **WHEN** the dialog is open
- **THEN** it offers "Editar estructura"
- **THEN** the summary block describes the current levels and totals

#### Scenario: Empty structure

- **WHEN** the community has no structure
- **THEN** the dialog offers to create it
- **THEN** the table area is replaced by the empty state

### Requirement: Structure tab name

The structure workspace SHALL label its tree tab "Esquema".

#### Scenario: Tab label

- **WHEN** an admin opens Estructura
- **THEN** the tree tab reads "Esquema"
- **THEN** no visible label says "Árbol"

#### Scenario: Documentation and empty states

- **WHEN** a screen or message points to the tree
- **THEN** it says "Esquema" instead of "Árbol"

### Requirement: Node type per level

The node form SHALL label the type with the configured name of the level and offer the
catalog that corresponds to it.

#### Scenario: Level 1 label

- **WHEN** the structure names level 1 "Torre"
- **THEN** the form label reads "Tipo de Torre"

#### Scenario: Level 2 label

- **WHEN** the structure names level 2 "Piso"
- **THEN** the form label reads "Tipo de Piso"
- **THEN** the options come from the level 2 and 3 catalog

#### Scenario: Custom type

- **WHEN** the admin chooses "Otro"
- **THEN** a text field asks for the custom name
- **THEN** the custom name is required to save

#### Scenario: Existing nodes

- **WHEN** a node has no type
- **THEN** the list shows "—" and does not force a type on edit

### Requirement: Branch depth when creating a level-1 node

The create form of a level-1 node SHALL let the admin choose whether the branch uses level
2 and level 3.

#### Scenario: Structure with three levels

- **WHEN** the structure defines three levels
- **THEN** the form shows "Usa nivel 2" and "Usa nivel 3", both checked by default

#### Scenario: Structure with two levels

- **WHEN** the structure defines two levels
- **THEN** only "Usa nivel 2" is offered, checked by default
- **THEN** there is no level 3 option and the form never sends `branchLevelCount = 3`
- **THEN** la generación múltiple envía como máximo dos niveles

#### Scenario: Single node branch

- **WHEN** the admin unchecks level 2
- **THEN** the created node is a leaf
- **THEN** the row does not offer to add children

#### Scenario: Reduce depth with children

- **WHEN** the admin edits a branch that already has children in a level that would be
  disabled
- **THEN** the response is `409 branch_has_deeper_children`
- **THEN** nothing changes

### Requirement: Generation entry point

The create dialog SHALL offer to create one node or several.

#### Scenario: Several

- **WHEN** the admin chooses "Varias"
- **THEN** the dialog asks for the numbering mode and its parameters
- **THEN** it shows a preview of the names before creating

#### Scenario: One

- **WHEN** the admin chooses "Una sola"
- **THEN** the dialog behaves as today

### Requirement: One-branch accordion

The structure tree SHALL keep a single branch open at a time and SHALL show a single
add button, the one for the level the administrator is standing on.

#### Scenario: Al entrar al esquema

- **WHEN** se abre la pestaña Esquema
- **THEN** solo se ven los nodos de nivel 1, colapsados
- **THEN** el botón de agregar nivel 1 queda al final de la lista

#### Scenario: Expandir un nodo

- **WHEN** se hace click en un nodo
- **THEN** se muestran sus hijos directos
- **THEN** las demás ramas quedan colapsadas
- **THEN** debajo de los hijos aparece el botón de agregar del nivel siguiente

#### Scenario: Un solo botón de agregar

- **WHEN** hay un nodo expandido
- **THEN** el botón de agregar nivel 1 no se muestra
- **THEN** solo el nodo expandido muestra su botón de agregar
- **THEN** el botón de agregar de un ancestro expandido tampoco se muestra

#### Scenario: Guardar una edición

- **WHEN** se guarda la edición de un nodo
- **THEN** el árbol conserva la rama abierta y el nodo sigue a la vista
- **THEN** no se muestra el estado de carga de la página completa

#### Scenario: Colapsar

- **WHEN** se vuelve a hacer click en el nodo expandido
- **THEN** se cierra solo esa rama y queda abierto el padre
- **THEN** el botón de agregar pasa a ser el del padre
- **THEN** al cerrar el nodo de nivel 1 vuelve a mostrarse el botón de agregar nivel 1

### Requirement: Level distinction

The tree SHALL indent each level and SHALL tint it with a palette color so the hierarchy
is readable at a glance.

#### Scenario: Indentation

- **WHEN** a node is nested one level below its parent
- **THEN** it is indented 24 more pixels than the parent

#### Scenario: Color per level

- **WHEN** nodes of different levels are shown
- **THEN** each level uses a different color from the chart tokens
- **THEN** the row shows a dot and a level pill tinted with that color
- **THEN** the add button is a rounded pill tinted with the color of the level it creates

#### Scenario: Typographic accent

- **WHEN** the tree shows nodes of different levels
- **THEN** level 1 is bold, level 2 is normal and level 3 is italic

#### Scenario: Optional badges

- **WHEN** the administrator unchecks "Mostrar nivel" or "Mostrar conteo"
- **THEN** the level pill or the child count disappears from every row`n- **THEN** the column keeps its width, so the table does not move
- **THEN** the level name and the count live in their own column, aligned between rows
- **THEN** the preference applies to the whole tree in that view

#### Scenario: Dark mode

- **WHEN** the dashboard uses the dark theme
- **THEN** the level colors follow the dark palette values

### Requirement: Spanish plural in counts

The tree SHALL pluralize the level name in Spanish instead of appending an `s`.

#### Scenario: Terminaciones

- **WHEN** el nivel se llama "Unidad", "Salón" o "Luz"
- **THEN** el conteo dice "unidades", "salones" y "luces"
- **THEN** con un solo elemento dice "1 unidad"

#### Scenario: Invariables

- **WHEN** el nivel se llama "Lunes" o "Crisis"
- **THEN** el plural no cambia
#### Scenario: Cierre del formulario

- **WHEN** el administrador hace clic fuera del formulario de agregar o editar
- **THEN** el formulario sigue abierto con los datos que tenía
- **THEN** solo se cierra con la X o con Cancelar

