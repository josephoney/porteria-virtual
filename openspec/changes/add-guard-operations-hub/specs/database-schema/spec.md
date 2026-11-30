## ADDED Requirements

### Requirement: Guard profiles

The database SHALL store the guard's RH, supervisor and emergency contact.

#### Scenario: Table

- **WHEN** el esquema se inspecciona
- **THEN** existe `guard_profiles` con `person_id` como PK y FK a `people`
- **THEN** incluye `blood_type`, `supervisor_name`, `supervisor_phone`,
  `emergency_contact_name`, `emergency_contact_phone`, `updated_by_person_id` y
  `updated_at`

#### Scenario: Borrado

- **WHEN** se borra la persona
- **THEN** su perfil se borra en cascada

#### Scenario: Sin duplicados

- **WHEN** se guarda un perfil
- **THEN** hay una sola fila por persona
