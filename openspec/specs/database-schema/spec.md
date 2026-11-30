## Purpose

Defines the persistence schema for the multi-tenant platform: organizations, communities, buildings, units, memberships, users, kiosks, calls, access points and audit events.
## Requirements
### Requirement: Organizations table
The system SHALL have an `organizations` table with UUID primary key, name, and timestamps.

#### Scenario: Create organization
- **WHEN** a row is inserted into `organizations` with a name
- **THEN** the row is persisted with an auto-generated UUID, `created_at`, and `updated_at`

#### Scenario: Legal representative fields
- **WHEN** the schema is inspected
- **THEN** `organizations` includes `legal_representative_name` varchar(40),
  `legal_representative_document` varchar(10) and `legal_representative_phone`
  varchar(17)
- **THEN** the legacy `legal_representative_person_id` remains nullable for compatibility

#### Scenario: Unique organization name
- **WHEN** a row is inserted with a name that already exists
- **THEN** the database rejects the insertion with a unique constraint violation

### Requirement: Access points table

The system SHALL have an `access_points` table with a name, type enum (door, gate,
turnstile), optional GPIO pin, direction, active flag and a reference to a `community`.

#### Scenario: Access point types

- **WHEN** a row is inserted with `type = 'door'`
- **THEN** the value is accepted

#### Scenario: Invalid access point type

- **WHEN** a row is inserted with an invalid type value
- **THEN** the database rejects the insertion with a check constraint violation

#### Scenario: Access point scoped to community

- **WHEN** an access point is created with `community_id`
- **THEN** it is linked to that community
- **THEN** deleting the community cascades to its access points

#### Scenario: Named access point

- **WHEN** a row is inserted with a name
- **THEN** the name is required and unique within the community

#### Scenario: Access point without GPIO

- **WHEN** a row is inserted with `gpio_pin = NULL`
- **THEN** the insertion is accepted

#### Scenario: Inactive access point

- **WHEN** `active = false`
- **THEN** new guard shifts cannot start at that access point
- **THEN** historical entries remain readable

### Requirement: Kiosks table
The system SHALL have a `kiosks` table linked to a `community` and, optionally, to an
`access_point` with a one-to-one relationship.

#### Scenario: Kiosk belongs to community
- **WHEN** a kiosk is created
- **THEN** `community_id` is required and references an existing community

#### Scenario: One kiosk per access point
- **WHEN** a kiosk is created with an `access_point_id` that already has a kiosk
- **THEN** the database rejects the insertion with a unique constraint violation

#### Scenario: Kiosk without access point
- **WHEN** a kiosk is created with `access_point_id = NULL`
- **THEN** the insertion is accepted
- **THEN** the kiosk remains usable for intercom until an access point is assigned

#### Scenario: Kiosk heartbeat tracking
- **WHEN** a kiosk sends a heartbeat
- **THEN** the `last_heartbeat` timestamp is updated

### Requirement: Users table
The system SHALL have a global `users` table with a globally unique email, hashed
password, name, active flag, and platform-admin flag. Authorization roles MUST live in
`memberships`, not on the user.

#### Scenario: User is a global identity
- **WHEN** a user is created with an email already present in `users`
- **THEN** the database rejects the insertion with a unique constraint violation

#### Scenario: User without tenant role
- **WHEN** a user row is inserted
- **THEN** it does not contain `role`, `organization_id`, or `location_id`
- **THEN** tenant access is granted only through memberships

#### Scenario: Platform admin flag
- **WHEN** a user is created with `is_platform_admin = true`
- **THEN** the value is persisted
- **THEN** it defaults to `false` when omitted

#### Scenario: Password is never returned in queries
- **WHEN** a user is selected from the database
- **THEN** the `password_hash` column exists in the schema but is never exposed in API
  responses

### Requirement: Visitors table
The system SHALL have a `visitors` table with type (permanent, temporary, delivery), validity period, and photo URL.

#### Scenario: Temporary visitor with expiration
- **WHEN** a visitor is created with `type = 'temporary'` and `valid_until` set
- **THEN** the validity period is stored and can be checked against current time

#### Scenario: Visitor linked to organization
- **WHEN** a visitor is created with a valid `organization_id`
- **THEN** the visitor is scoped to that organization

### Requirement: Calls table
The system SHALL have a `calls` table tracking WebRTC calls with status (pending,
active, ended, missed) and duration, scoped to a community.

#### Scenario: Call lifecycle
- **WHEN** a call is created with `status = 'pending'`
- **THEN** the row is persisted
- **WHEN** the call is answered and `status` is updated to `'active'`
- **THEN** the change is persisted

#### Scenario: Call with zero duration
- **WHEN** a call is ended before being answered
- **THEN** `duration` is NULL and `status` is `'missed'`

#### Scenario: Call community scoping
- **WHEN** a call is created
- **THEN** it stores `community_id` derived from the kiosk
- **THEN** `access_point_id` is nullable

### Requirement: Events table with TimescaleDB
The system SHALL have an `events` table configured as a TimescaleDB hypertable,
partitioned by `created_at` in 7-day chunks, scoped by organization and community.

#### Scenario: Hypertable creation
- **WHEN** the migration is applied
- **THEN** `events` is converted to a hypertable with `chunk_time_interval = 7 days`

#### Scenario: Time-range query performance
- **WHEN** querying events for a specific week
- **THEN** only the relevant chunks are scanned, not the entire table

#### Scenario: Event metadata as JSONB
- **WHEN** an event is created with `metadata = { "door_id": "abc", "method": "qr_code" }`
- **THEN** the metadata is stored as JSONB and queryable with PostgreSQL JSON operators

#### Scenario: Event community scoping
- **WHEN** an event is inserted
- **THEN** `community_id` references the community where it occurred
- **THEN** the former `location_id` column is no longer used

### Requirement: Guard rounds table
The system SHALL have a `guard_rounds` table defining round routes with scheduled time
and completion tracking, scoped to a community.

#### Scenario: Guard round with checkpoints
- **WHEN** a guard round is created with `scheduled_at`
- **THEN** the round is linked to a guard (user) and a community

#### Scenario: Round completion
- **WHEN** all checkpoints of a round are scanned
- **THEN** `completed_at` is set and `status` changes to `'completed'`

#### Scenario: Round community scoping
- **WHEN** a guard round is created
- **THEN** `community_id` is required and references a community of the guard's
  organization

### Requirement: Guard checkpoints table
The system SHALL have a `guard_checkpoints` table defining ordered checkpoints within a round.

#### Scenario: Ordered checkpoints
- **WHEN** checkpoints are created with sequential `order_index` values
- **THEN** they maintain the order for sequential scanning

#### Scenario: Checkpoint scan
- **WHEN** a guard scans a checkpoint QR
- **THEN** `scanned_at` is set with the timestamp

### Requirement: Access codes table
The system SHALL have an `access_codes` table for temporary QR access codes with validity window and usage tracking.

#### Scenario: One-time use access code
- **WHEN** an access code is used (`used_at` is set)
- **THEN** the code cannot be reused

#### Scenario: Expired access code
- **WHEN** `valid_until` is in the past
- **THEN** the code is considered invalid regardless of `used_at`

### Requirement: Refresh tokens table
The system SHALL have a `refresh_tokens` table for JWT refresh token rotation.

#### Scenario: Token revocation
- **WHEN** `revoked` is set to true
- **THEN** the token cannot be used for refresh

#### Scenario: Token expiration
- **WHEN** `expires_at` is in the past
- **THEN** the token is considered invalid regardless of `revoked`

### Requirement: Tenant slugs

The system SHALL add a unique `slug` column to `organizations` and `communities`.

#### Scenario: Organization slug column
- **WHEN** the schema is inspected
- **THEN** `organizations` includes `slug` varchar(60) NOT NULL
- **THEN** a unique index exists on `organizations.slug`

#### Scenario: Community slug column
- **WHEN** the schema is inspected
- **THEN** `communities` includes `slug` varchar(60) NOT NULL
- **THEN** a unique index exists on `communities.slug`

#### Scenario: Backfill existing rows
- **WHEN** the migration runs on existing data
- **THEN** every organization and community receives a slug derived from its name
- **THEN** collisions are resolved with a numeric suffix
- **THEN** `NOT NULL` is applied after the backfill

### Requirement: Invitations table

The system SHALL have an `invitations` table for onboarding.

#### Scenario: Invitation columns
- **WHEN** the schema is inspected
- **THEN** `invitations` includes `id`, `token_hash`, `email`, `organization_id`,
  `community_id`, `unit_id`, `role`, `status`, `expires_at`, `accepted_at`,
  `invited_by`, `created_at`, `updated_at`

#### Scenario: Invitation status enum
- **WHEN** the schema is inspected
- **THEN** `status` accepts `pending`, `accepted`, `revoked`, and `expired`

#### Scenario: Invitation indexes
- **WHEN** the migration is applied
- **THEN** a unique index exists on `token_hash`
- **THEN** indexes exist on `(email, status)` and `(community_id, status)`

#### Scenario: Cascade rules
- **WHEN** an organization or community is deleted
- **THEN** its invitations are deleted
- **WHEN** the inviting user is deleted
- **THEN** `invited_by` is set to null

### Requirement: Outbox events table

The system SHALL have an `outbox_events` table for reliable event delivery.

#### Scenario: Outbox table columns
- **WHEN** the schema is inspected
- **THEN** `outbox_events` includes `id`, `event_id`, `event_type`, `aggregate_type`,
  `aggregate_id`, `organization_id`, `community_id`, `payload`, `status`, `attempts`,
  `available_at`, `processed_at`, `last_error`, `created_at`

#### Scenario: Status enum
- **WHEN** the schema is inspected
- **THEN** the `status` column accepts only `pending`, `processing`, `done`, `dead`

#### Scenario: Delivery indexes
- **WHEN** the migration is applied
- **THEN** indexes exist on `(status, available_at)` and `(event_id)`

#### Scenario: Retention column
- **WHEN** a row is marked `done`
- **THEN** `processed_at` is set so the purge job can delete old rows

### Requirement: Kiosk device credential

Kiosks SHALL have a device credential for signaling authentication.

#### Scenario: Device token column
- **WHEN** the schema is inspected
- **THEN** `kiosks` includes `device_token_hash` varchar(255) and `device_token_rotated_at`

#### Scenario: Provisioning
- **WHEN** a kiosk is provisioned
- **THEN** a random device token is generated and only its hash is stored
- **THEN** the raw token is returned once

#### Scenario: Rotation
- **WHEN** an admin rotates a kiosk token
- **THEN** the old hash is replaced and the old token stops working

### Requirement: Kiosk rpi uniqueness

The migration SHALL prevent ambiguous kiosk identities.

#### Scenario: Unique index
- **WHEN** the migration is applied
- **THEN** a unique constraint exists on `kiosks.rpi_id` (or on
  `(community_id, rpi_id)` if community-scoped resolution is chosen)

#### Scenario: Duplicate cleanup
- **WHEN** duplicates exist before applying the constraint
- **THEN** the migration renames the legacy row or removes the legacy organization
- **THEN** the migration fails loudly if it cannot resolve a duplicate safely

### Requirement: Legacy tenant isolation

The migration SHALL leave any legacy tenant isolated until a backup and maintenance
window allow destructive cleanup.

#### Scenario: Legacy organization remains isolated
- **WHEN** an organization with no active memberships is detected
- **THEN** its kiosks are renamed so they cannot collide with active `rpi_id` values
- **THEN** no user can obtain a membership context for that organization

#### Scenario: Cleanup follow-up
- **WHEN** the destructive cleanup is scheduled
- **THEN** a verified backup exists
- **THEN** the affected organization/community/kiosk/call counts are recorded before
  deletion

#### Scenario: Rollback
- **WHEN** the migration is rolled back
- **THEN** the documented rollback restores the unique/rpi state where possible

### Requirement: Guard shifts table

The system SHALL have a `guard_shifts` table for personal guard work sessions.

#### Scenario: Shift fields

- **WHEN** a row is inserted
- **THEN** it includes `community_id`, `guard_person_id`, `guard_account_id?`, `status`,
  `started_at`, `ended_at?`, `ended_by_person_id?`, `closed_reason?`, `created_at` and
  `updated_at`

#### Scenario: One open shift per guard

- **WHEN** a second open shift is inserted for the same `guard_person_id`
- **THEN** the database rejects it with a unique constraint violation

#### Scenario: Multiple guards per access point

- **WHEN** two guards have open shifts with segments at the same access point
- **THEN** both rows are accepted

### Requirement: Guard shift segments table

The system SHALL have a `guard_shift_segments` table for the access point covered during
each part of a shift.

#### Scenario: Segment fields

- **WHEN** a row is inserted
- **THEN** it includes `shift_id`, `access_point_id`, `started_at`, `ended_at?`,
  `end_reason?` and `created_at`

#### Scenario: One open segment per shift

- **WHEN** a second open segment is inserted for the same `shift_id`
- **THEN** the database rejects it with a unique constraint violation

### Requirement: Bitácora entries table

The system SHALL have an immutable `bitacora_entries` table keyed by community and access
point.

#### Scenario: Entry fields

- **WHEN** a row is inserted
- **THEN** it includes `community_id`, `access_point_id`, `access_point_name`, `shift_id?`,
  `type`, `source`, `author_person_id?`, `author_account_id?`, `pass_id?`,
  `pass_scan_id?`, `summary`, `details` jsonb and `created_at`
- **THEN** it does not include `updated_at`

#### Scenario: Entry indexes

- **WHEN** the schema is inspected
- **THEN** indexes exist on `(community_id, access_point_id, created_at DESC)`,
  `(shift_id, created_at DESC)`, `(pass_id)` and `(type, created_at DESC)`

### Requirement: Bitácora comments table

The system SHALL have a `bitacora_comments` table for append-only additions.

#### Scenario: Comment fields

- **WHEN** a row is inserted
- **THEN** it includes `entry_id`, `author_person_id?`, `author_account_id?`, `body` and
  `created_at`

#### Scenario: Comment index

- **WHEN** the schema is inspected
- **THEN** an index exists on `(entry_id, created_at)`

### Requirement: Bitácora immutability

The system SHALL reject updates to bitácora entries and comments at the database level.

#### Scenario: Update rejected

- **WHEN** an `UPDATE` is executed on `bitacora_entries` or `bitacora_comments`
- **THEN** the database raises an exception

### Requirement: Bitácora destination and authorizer columns

The bitácora entries table SHALL store the visitor destination and the pass authorizer.

#### Scenario: Columns

- **WHEN** `bitacora_entries` is inspected
- **THEN** it includes `destination_location_unit_id?`, `destination_path?`,
  `authorized_by_person_id?` and `authorized_by_name?`

#### Scenario: Snapshot

- **WHEN** the destination location is renamed or deleted
- **THEN** `destination_path` and `authorized_by_name` keep their value

### Requirement: Pass scans access point and shift

The system SHALL link each QR scan to the shift and access point where it happened.

#### Scenario: Scan fields

- **WHEN** a scan is inserted
- **THEN** it stores `shift_id`, `access_point_id`, `access_point_name`,
  `confirmed_by_person_id?` and `confirmed_by_account_id?`

#### Scenario: Legacy rows

- **WHEN** a scan row predates the change
- **THEN** the new nullable columns remain `NULL`

### Requirement: Membership default access point

The system SHALL store an optional default access point on memberships.

#### Scenario: Default assignment

- **WHEN** a membership is updated with `default_access_point_id`
- **THEN** the value references an existing access point
- **THEN** deleting the access point sets the column to `NULL`

### Requirement: Paused columns

The database SHALL store when and why a pass QR was paused.

#### Scenario: Columnas

- **WHEN** se aplica la migración
- **THEN** `access_passes` tiene `qr_paused_at` y `qr_paused_reason`
- **THEN** ambos son nulos para los pases existentes

#### Scenario: Valores

- **WHEN** el residente reactiva el pase
- **THEN** ambos vuelven a nulo

### Requirement: Access passes table

The system SHALL have an `access_passes` table for dynamic QR passes.

#### Scenario: Pass columns

- **WHEN** the schema is inspected
- **THEN** `access_passes` includes `id`, `community_id`, `location_unit_id`,
  `structure_id`, `created_by_person_id`, `authorized_by_person_id`,
  `authorized_by_delegation_id`, `visitor_first_name`, `visitor_last_name`,
  `visitor_document`, `has_vehicle`, `vehicle_plate`, `type`, `valid_from`,
  `valid_until`, `allowed_days`, `time_from`, `time_to`, `status`, `presence_state`,
  `link_token_hash`, `link_expires_at`, `device_key_hash`, `pin_hash`, `pin_enabled`,
  `pin_failed_attempts`, `pin_locked_until`, `bound_at`, `entry_at`, `exit_at`,
  `entry_count`, `exit_count`, `created_at`, `updated_at`

#### Scenario: Location references

- **WHEN** a pass is created
- **THEN** `location_unit_id` references a `location_units` row in the same community
- **THEN** `structure_id` references the structure that contains that unit
- **THEN** the unit is a leaf (`level_position = level_count`)

#### Scenario: Pass indexes

- **WHEN** the migration is applied
- **THEN** a unique index exists on `link_token_hash`
- **THEN** indexes exist on `(community_id, status)`,
  `(location_unit_id, created_at DESC)`, and `(valid_until) WHERE status = 'active'`

#### Scenario: Reserved delegation

- **WHEN** the MVP schema is inspected
- **THEN** `authorized_by_delegation_id` is nullable and has no foreign key
- **THEN** the pass service stores `NULL` until the subuser change is implemented

### Requirement: Pass scans table

The system SHALL have a `pass_scans` table for the bitácora.

#### Scenario: Scan columns

- **WHEN** the schema is inspected
- **THEN** `pass_scans` includes `id`, `pass_id`, `guard_person_id`, `guard_account_id`,
  `community_id`, `location_unit_id`, `structure_id`, `visitor_first_name`,
  `visitor_last_name`, `visitor_document`, `vehicle_plate`, `action`, `result`, `reason`,
  `token_jti`, `status`, `scanned_at`, `confirmed_at`

#### Scenario: Guard references

- **WHEN** a scan is created
- **THEN** `guard_person_id` references the `people` row of the guard
- **THEN** `guard_account_id` optionally references the `accounts` row used to log in

#### Scenario: Unique token jti

- **WHEN** a scan is inserted with a `token_jti` already used
- **THEN** the database rejects it with a unique constraint violation

#### Scenario: Scan indexes

- **WHEN** the migration is applied
- **THEN** a unique index exists on `token_jti`
- **THEN** indexes exist on `(pass_id, scanned_at DESC)`,
  `(community_id, scanned_at DESC)`, and `(status, scanned_at)` for pending cleanup

### Requirement: Pass alerts table

The system SHALL have a `pass_alerts` table reserved for missing-exit alerts.

#### Scenario: Alert columns

- **WHEN** the schema is inspected
- **THEN** `pass_alerts` includes `id`, `pass_id`, `community_id`, `type`, `status`,
  `due_at`, `created_at`, `resolved_at`, `resolved_by_person_id`

#### Scenario: One open alert per pass and type

- **WHEN** an open alert already exists for the same pass and type
- **THEN** the database rejects a duplicate open alert
- **THEN** the constraint is a partial unique index on `(pass_id, type)`
  `WHERE status = 'open'`

#### Scenario: MVP reserved

- **WHEN** the MVP runs
- **THEN** no missing-exit worker is enabled
- **THEN** the table stays empty until Phase 2

### Requirement: Outbox topic

The outbox SHALL route events by topic.

#### Scenario: Topic column

- **WHEN** the schema is inspected
- **THEN** `outbox_events` includes `topic` varchar(20) NOT NULL default `events`

#### Scenario: Existing rows

- **WHEN** the migration runs
- **THEN** existing outbox rows are set to `topic = 'events'`

#### Scenario: Topic index

- **WHEN** the migration is applied
- **THEN** an index exists on `(topic, status, available_at)`

#### Scenario: Main worker only

- **WHEN** the MVP outbox worker polls
- **THEN** it claims only rows with `topic = 'events'`
- **THEN** notification rows are not produced until Phase 2

### Requirement: Branch depth column

`location_units` SHALL store the branch level count.

#### Scenario: Columns

- **WHEN** the schema is inspected
- **THEN** `location_units` includes `branch_level_count` (smallint, nullable)
- **THEN** `branch_level_count` is between 1 and 3 when present

#### Scenario: Backfill

- **WHEN** the migration runs on existing data
- **THEN** every node gets `branch_level_count = level_count` of its structure
- **THEN** the leaf behavior of existing nodes does not change

#### Scenario: Null means inherit

- **WHEN** a node has `branch_level_count = NULL`
- **THEN** readers fall back to the structure level count

### Requirement: Node type columns

`location_units` SHALL store a node type independent of the legacy section type.

#### Scenario: Columns

- **WHEN** the schema is inspected
- **THEN** `location_units` includes `node_type` (text, nullable) and
  `node_type_label` (text, nullable)

#### Scenario: Legacy backfill

- **WHEN** the migration runs
- **THEN** level-1 nodes copy `section_type` into `node_type` and `section_type_label` into
  `node_type_label`
- **THEN** `section_type` remains readable for compatibility

#### Scenario: No destructive change

- **WHEN** the migration runs
- **THEN** no existing column is dropped or rewritten in place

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

