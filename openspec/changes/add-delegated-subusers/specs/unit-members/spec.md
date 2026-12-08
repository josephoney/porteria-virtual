## ADDED Requirements

### Requirement: Single responsible per unit

Each unit SHALL have exactly one responsible resident, assigned by the platform and
transferable by the responsible or an administrator.

#### Scenario: First membership becomes responsible
- **WHEN** the first resident membership is created for a unit
- **THEN** that person becomes the responsible of the unit
- **THEN** the membership records the unit member role `responsible`

#### Scenario: Second resident joins
- **WHEN** another resident joins a unit that already has a responsible
- **THEN** the new person becomes a `member`, never a second responsible
- **THEN** the database rejects a second `responsible` for the same unit

#### Scenario: Existing units
- **WHEN** the migration runs over units that already have residents
- **THEN** each unit ends with exactly one responsible
- **THEN** units without residents do not get a synthetic responsible

#### Scenario: Transfer
- **WHEN** the responsible transfers the role to another member of the unit
- **THEN** the previous responsible becomes a `member` in the same transaction
- **THEN** the transfer is audited as `unit.responsible_changed`

### Requirement: Invite unit members by email

The responsible SHALL invite people to their unit by email address.

#### Scenario: Invite
- **WHEN** the responsible submits an email for their unit
- **THEN** an invitation of kind `unit_member` is created with a hashed token and an
  expiry
- **THEN** the invitation is sent to that email address

#### Scenario: Duplicate invitation
- **WHEN** a pending invitation already exists for the same email and unit
- **THEN** the request is rejected with a stable conflict code
- **THEN** no second invitation is created

#### Scenario: Already a member
- **WHEN** the email belongs to a person who is already a member of the unit
- **THEN** the request is rejected and no invitation is created

#### Scenario: Member tries to invite
- **WHEN** a `member` of the unit tries to invite
- **THEN** the request is rejected with 403

#### Scenario: Unit outside scope
- **WHEN** a resident tries to invite to a unit where they are not the responsible
- **THEN** the request is rejected with 403

#### Scenario: Resend and revoke
- **WHEN** the responsible resends or revokes a pending invitation
- **THEN** the previous token stops working and the action is audited

### Requirement: Accept an invitation without a full account

Accepting an invitation SHALL create the membership with a name and no mandatory
password.

#### Scenario: Acceptance
- **WHEN** the invited person opens the link and submits their name
- **THEN** a person, an account without password, a membership, a `location_residents`
  row and a `unit_members` row are created in one transaction
- **THEN** the session starts without asking for a password

#### Scenario: Email already has an account
- **WHEN** the invited email already belongs to an account
- **THEN** the membership is attached to that person instead of creating a duplicate
- **THEN** the acceptance requires that person to be signed in with the invited email

#### Scenario: Expired or revoked invitation
- **WHEN** the link is expired, revoked or already accepted
- **THEN** the acceptance is rejected with a stable code
- **THEN** the page explains that the invitation is no longer valid

### Requirement: Passwordless sign-in

A person without a password SHALL sign in with a single-use link sent to their email.

#### Scenario: Request a link
- **WHEN** a known email requests access
- **THEN** a single-use token valid for 15 minutes is created and emailed
- **THEN** the response does not reveal whether the email exists

#### Scenario: Consume the link
- **WHEN** the person opens a valid link
- **THEN** the token is consumed and a session is issued
- **THEN** the same token cannot be used again

#### Scenario: Rate limit
- **WHEN** more than five links are requested for the same email within an hour
- **THEN** additional requests are rejected with a stable code

#### Scenario: Optional password
- **WHEN** the person defines a password from their profile
- **THEN** they can also sign in with email and password
- **THEN** passwordless sign-in keeps working

### Requirement: Shared unit information

Every member SHALL see the information of their unit and act on it.

#### Scenario: Unit view
- **WHEN** a member opens their unit
- **THEN** they see the unit, the responsible and the other members
- **THEN** they see the active passes and the access history of the unit

#### Scenario: Authorize a visitor
- **WHEN** a member creates a pass for their unit
- **THEN** the pass is created for that unit
- **THEN** the pass records the member as authorizer

#### Scenario: Other units
- **WHEN** a member requests passes or history of a unit where they are not a member
- **THEN** the response is 403/404

#### Scenario: Member cannot manage
- **WHEN** a member tries to invite, revoke or transfer
- **THEN** the request is rejected with 403

### Requirement: Authorizer traceability

Passes SHALL record which unit member authorized the access.

#### Scenario: Member authorizes
- **WHEN** a member creates a pass
- **THEN** `authorized_by_person_id` is the member's person
- **THEN** `authorized_by_delegation_id` references the member's `unit_members` row
- **THEN** the bitácora shows the member and the responsible of the unit

#### Scenario: Responsible authorizes
- **WHEN** the responsible creates a pass
- **THEN** the pass records the responsible as authorizer
- **THEN** `authorized_by_delegation_id` references the responsible's row

### Requirement: Revocation of a unit member

The responsible or an administrator SHALL revoke a member immediately.

#### Scenario: Revoke
- **WHEN** the responsible revokes a member
- **THEN** the member can no longer create passes or read the unit
- **THEN** the revocation is audited

#### Scenario: Existing passes
- **WHEN** a member is revoked
- **THEN** used passes remain in the history
- **THEN** pending passes are revoked according to policy

#### Scenario: Device sessions
- **WHEN** the member is revoked
- **THEN** the sessions issued to that member stop working on the next request
