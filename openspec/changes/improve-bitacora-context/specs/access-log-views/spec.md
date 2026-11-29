## ADDED Requirements

### Requirement: Authorizer context in the log

The readable bitácora SHALL show where the authorizing person comes from, not only their name.

#### Scenario: List column

- **WHEN** an entry has an authorizer with a known unit
- **THEN** the «Autorizó» column shows `Nombre · Unidad`
- **WHEN** the unit is unknown
- **THEN** it shows the name and `—` for the unit

#### Scenario: Detail

- **WHEN** the entry detail is opened
- **THEN** it shows the authorizer's name, unit, document and phone
- **THEN** empty values are shown as `—`

#### Scenario: Common area and unit destination

- **WHEN** the pass destination is a common area or a unit
- **THEN** the authorizer context is the same: the person and their residence unit
- **THEN** the destination stays a separate field

### Requirement: Action badge in the observation column

The observation column SHALL identify the action with a colored badge next to the
existing summary.

#### Scenario: Entry

- **WHEN** the entry records an entry
- **THEN** the badge says «Ingresó» and is green

#### Scenario: Exit

- **WHEN** the entry records an exit
- **THEN** the badge says «Salió» and is blue

#### Scenario: Rejected

- **WHEN** the entry records a rejection or a denied scan
- **THEN** the badge says «Rechazado» and is red

#### Scenario: Other entries

- **WHEN** the entry is a shift, a manual entry or a comment
- **THEN** no action badge is shown
- **THEN** the summary keeps its place

### Requirement: Notes column with counters

The «Comentarios» column SHALL become «Notas», with three counters: comentarios,
novedades and fotos. Un comentario es una adición a un registro ya creado; una
novedad es el texto que el guardia escribe al crear el registro.

#### Scenario: Counters

- **WHEN** the row is rendered
- **THEN** it shows a post-it icon with the comment count
- **THEN** a newspaper icon with the novedades count
- **THEN** a camera icon with the photo count

#### Scenario: Tooltips

- **WHEN** the pointer rests on a counter
- **THEN** it reads «1 comentario» / «2 comentarios», «1 novedad» / «2 novedades»,
  «1 foto» / «2 fotos» according to the value
- **THEN** el tooltip de comentarios y el de novedades no se mezclan aunque ambos
  cuenten 1

#### Scenario: Zeros

- **WHEN** a counter is zero
- **THEN** it still renders the icon and `0`
- **THEN** the tooltip uses the plural form

#### Scenario: Detail

- **WHEN** the user opens the detail
- **THEN** the guard note, the comments and the evidence keep their sections
