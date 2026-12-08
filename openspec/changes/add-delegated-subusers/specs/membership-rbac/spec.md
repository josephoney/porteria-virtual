## ADDED Requirements

### Requirement: Unit member scope

Authorization SHALL consider the person's unit membership in addition to the membership
role.

#### Scenario: Responsible acts
- **WHEN** the responsible of a unit acts on that unit
- **THEN** their membership role and their unit member role apply
- **THEN** they can invite, revoke and transfer within the unit

#### Scenario: Member acts
- **WHEN** a unit member acts on their unit
- **THEN** they can read the unit, its passes and its history
- **THEN** they can create passes for that unit

#### Scenario: Outside the unit
- **WHEN** a person acts on a unit where they have no unit membership
- **THEN** the request is rejected with 403

#### Scenario: Revoked membership
- **WHEN** the unit member row is revoked
- **THEN** every unit action is denied immediately
