## MODIFIED Requirements

### Requirement: Destination and authorizer

The system SHALL record the visitor's destination and the person who authorized the pass for each access entry, including that person's residence unit, document and phone.

#### Scenario: Pass entries store destination and authorizer

- **WHEN** a `pass_entry`, `pass_exit` or `pass_rejected` entry is written
- **THEN** it stores `destination_location_unit_id`, `destination_path`,
  `authorized_by_person_id` and `authorized_by_name`
- **THEN** `destination_path` is a snapshot of the location path at write time
- **THEN** it stores `authorized_by_unit_path`, `authorized_by_document` and
  `authorized_by_phone` as a snapshot of the authorizer

#### Scenario: Authorizer with several memberships

- **WHEN** the authorizer has more than one active membership with a unit in the
  community
- **THEN** the snapshot uses the most recent membership

#### Scenario: Denied scan

- **WHEN** a denied scan references a pass
- **THEN** the `scan_denied` entry stores the pass destination and authorizer
- **THEN** an invalid token without a pass leaves those columns `NULL`

#### Scenario: Manual and shift entries

- **WHEN** a manual or shift entry is written
- **THEN** destination and authorizer may be `NULL`

#### Scenario: List and detail

- **WHEN** the bitácora list or detail is returned
- **THEN** it exposes `destinationPath` and `authorizedByName`
- **THEN** it exposes `authorizedByUnitPath`, `authorizedByDocument` and
  `authorizedByPhone`
- **THEN** for entries written before the snapshot, the values are resolved at read
  time when the person still exists

#### Scenario: Retention

- **WHEN** the data retention window anonymizes visitor data
- **THEN** the authorizer's unit, document and phone snapshot is preserved

## ADDED Requirements

### Requirement: Entry counters

The system SHALL expose per-entry counters for comments, novedades and photos, and
SHALL keep comentarios and novedades distinct.

#### Scenario: List row counters

- **WHEN** the bitácora list is returned
- **THEN** each row includes `commentCount`, `newsCount` and `photoCount`
- **THEN** `photoCount` counts the photos of the linked scan

#### Scenario: Comentario versus novedad

- **WHEN** el guardia crea el registro y escribe una novedad
- **THEN** esa entrada cuenta como una novedad (`newsCount = 1`)
- **WHEN** alguien agrega un comentario después sobre un registro ya creado
- **THEN** ese texto cuenta como comentario (`commentCount`) y no como novedad
- **WHEN** el registro se crea sin novedad
- **THEN** `newsCount` es 0

#### Scenario: Entrada manual

- **WHEN** el guardia registra una novedad suelta (entrada manual)
- **THEN** el registro aparece como una fila propia
- **THEN** su `newsCount` es 1 y sus comentarios son los que se agreguen después

#### Scenario: No N+1

- **WHEN** a page of entries is returned
- **THEN** the counters are resolved in the same query, not one query per row

#### Scenario: Entry without scan

- **WHEN** the entry has no linked scan
- **THEN** `photoCount` is 0
