# invitation-onboarding Specification

## Purpose
TBD - created by archiving change add-tenant-entry-and-platform-console. Update Purpose after archive.
## Requirements
### Requirement: Invitations table

The system SHALL store onboarding invitations with a single-use token hash.

#### Scenario: Invitation columns
- **WHEN** the schema is inspected
- **THEN** `invitations` includes `id`, `token_hash`, `email`, `organization_id`,
  `community_id?`, `location_unit_id?`, `role`, `status`, `expires_at`, `accepted_at`,
  `invited_by`, `created_at`, `updated_at`

#### Scenario: Token never stored in plain text
- **WHEN** an invitation is created
- **THEN** only the SHA-256 hash of the token is stored
- **THEN** the raw token is returned once in the invitation link

#### Scenario: Unique token
- **WHEN** a duplicate `token_hash` is inserted
- **THEN** the database rejects it

### Requirement: Create invitation

Authorized users SHALL create invitations within their membership scope.

#### Scenario: Platform admin invites org admin
- **WHEN** a platform admin invites an email as `org_admin` for an organization
- **THEN** the invitation is created without community or location unit

#### Scenario: Org admin invites community staff
- **WHEN** an `org_admin` invites an email as `community_admin` in their organization
- **THEN** the invitation is created with the selected community

#### Scenario: Community admin invites resident
- **WHEN** an `org_admin` or `community_admin` invites an email as `resident` for a leaf
  in their community
- **THEN** the invitation is created with community and `location_unit_id`

#### Scenario: Scope violation
- **WHEN** a `community_admin` tries to invite a role or location outside their community
- **THEN** the response has status 403

#### Scenario: Role scope validation
- **WHEN** an occupant role is invited without a location unit
- **THEN** the response has status 400

#### Scenario: Existing member
- **WHEN** the email already has an active membership for the same scope and role
- **THEN** the response has status 409

#### Scenario: Link returned
- **WHEN** the invitation is created
- **THEN** the response includes the invitation link exactly once
- **THEN** the link is not retrievable again from the database

#### Scenario: Expiration
- **WHEN** an invitation is created without an explicit expiration
- **THEN** it expires after the configured default (7 days)

### Requirement: Invitation lifecycle

Invitations SHALL support revoke, resend, and expiration.

#### Scenario: Revoke
- **WHEN** an authorized user revokes a pending invitation
- **THEN** its status becomes `revoked`
- **THEN** the token can no longer be accepted

#### Scenario: Resend
- **WHEN** an authorized user resends a pending invitation
- **THEN** a new token is generated and the previous token is invalidated
- **THEN** the new link is returned once

#### Scenario: Expired invitation
- **WHEN** `expires_at` is in the past
- **THEN** the invitation is considered expired
- **THEN** acceptance returns status 410

#### Scenario: Already accepted
- **WHEN** an accepted invitation token is used again
- **THEN** the response has status 410

### Requirement: Public invitation preview

The API SHALL expose a public preview for a valid token.

#### Scenario: Valid token preview
- **WHEN** `GET /api/public/invitations/:token` is requested with a valid token
- **THEN** the response contains the community name, unit code, role, and a masked email

#### Scenario: Invalid or expired token
- **WHEN** the token is invalid, revoked, or expired
- **THEN** the response has status 404 or 410 with a generic message

#### Scenario: No sensitive data
- **WHEN** the preview is returned
- **THEN** it does not contain the full email, membership list, or user data

### Requirement: Accept invitation for a new user

A new user SHALL accept an invitation and create their account.

#### Scenario: New account
- **WHEN** `POST /api/public/invitations/:token/accept` receives `{ name, password }`
  for an email that does not exist
- **THEN** a user is created with a bcrypt password hash
- **THEN** a membership is created with the invitation scope and role
- **THEN** the invitation is marked `accepted`
- **THEN** the response contains tokens and the active membership

#### Scenario: Weak password
- **WHEN** the password has fewer than 8 characters
- **THEN** the response has status 400

#### Scenario: Duplicate email created concurrently
- **WHEN** two accepts for the same new email race
- **THEN** only one user is created
- **THEN** the other request returns status 409

### Requirement: Accept invitation for an existing user

An existing account SHALL NOT be taken over by an invitation token.

#### Scenario: Existing email without session
- **WHEN** the email already exists and the request has no valid access token
- **THEN** the response has status 409 instructing the user to log in first
- **THEN** no password is changed

#### Scenario: Existing email with session
- **WHEN** the authenticated user's email matches the invitation email
- **THEN** the membership is created for that user
- **THEN** the invitation is marked `accepted`
- **THEN** the response contains the new active context

#### Scenario: Session for a different email
- **WHEN** the authenticated user's email does not match the invitation
- **THEN** the response has status 403

### Requirement: Invitation audit and rate limiting

Invitation operations SHALL be audited and protected.

#### Scenario: Audit events
- **WHEN** an invitation is created, revoked, resent, accepted, or expires
- **THEN** an event is recorded with the invitation id, actor, and result

#### Scenario: Rate limit create
- **WHEN** an actor exceeds the configured invitations per hour
- **THEN** the response has status 429

#### Scenario: Rate limit accept
- **WHEN** a token or IP exceeds the configured accept attempts per minute
- **THEN** the response has status 429

### Requirement: Delivery adapter

Invitation delivery SHALL be behind an adapter so email can be added later.

#### Scenario: Manual provider
- **WHEN** no email provider is configured
- **THEN** the system returns the invitation link to the admin
- **THEN** the operation succeeds without sending email

#### Scenario: Email provider later
- **WHEN** an email provider is configured
- **THEN** the link is delivered through it without changing the invitation domain logic

### Requirement: Invitation acceptance page

The dashboard SHALL expose a public `/invite/:token` route.

#### Scenario: Valid token renders the acceptance page
- **WHEN** a visitor opens `/invite/:token` with a valid token
- **THEN** the app shows the community, unit, role and masked email
- **THEN** it shows a form for new users or a login prompt for existing accounts

#### Scenario: New user completes the form
- **WHEN** the visitor submits name and password
- **THEN** the app calls `POST /api/public/invitations/:token/accept`
- **THEN** on success it stores the returned tokens and redirects to the dashboard with the active context

#### Scenario: Existing user
- **WHEN** the preview email already has an account
- **THEN** the page prompts the user to log in first
- **THEN** after login it submits the accept request with the session

#### Scenario: Invalid, expired or revoked token
- **WHEN** the token is invalid, expired or revoked
- **THEN** the page shows a generic invalid-invitation state
- **THEN** no form is submitted

### Requirement: Invite unregistered residents by email

Authorized users SHALL invite an email address that does not have an account yet,
without creating the person or the account at invitation time.

#### Scenario: New email invited as resident
- **WHEN** an `org_admin` or `community_admin` invites an unknown email as `resident`
  for one unit of their community
- **THEN** an invitation is created with `status = 'pending'`
- **THEN** no person or account is created yet
- **THEN** the response includes the invitation link exactly once
- **THEN** the invitation email is sent when the provider is configured

#### Scenario: No existing user required
- **WHEN** the invite form is rendered
- **THEN** the resident email is a free text field
- **THEN** choosing a pre-existing user is optional, not required

#### Scenario: Email already a member
- **WHEN** the email already has an active membership for the same scope and role
- **THEN** the response has status 409
- **THEN** the message identifies the existing membership

#### Scenario: Email outside the actor scope
- **WHEN** a `community_admin` invites an email for a unit of another community
- **THEN** the response has status 403

### Requirement: Invitation covers multiple units

An invitation SHALL record every unit it grants, and acceptance SHALL enroll the
resident in all of them.

#### Scenario: Multiple units in the same community
- **WHEN** an invitation is created with two or more units of the same community
- **THEN** the invitation records all of them
- **THEN** the preview lists the units and their location path

#### Scenario: Mixed communities rejected
- **WHEN** the selected units belong to different communities
- **THEN** the response has status 400

#### Scenario: Membership per unit on acceptance
- **WHEN** the invitee accepts an invitation with N units
- **THEN** one membership is created for each unit that is not already granted
- **THEN** memberships that already exist are left untouched
- **THEN** the response reports how many memberships were created

#### Scenario: All units already granted
- **WHEN** every unit in the invitation is already granted to that account
- **THEN** the response has status 409
- **THEN** no duplicate membership is created

### Requirement: Invitation entry points

The dashboard SHALL offer the resident invitation from the unit surfaces.

#### Scenario: Unit row action
- **WHEN** an authorized user opens the actions of a unit
- **THEN** an "Invitar residente" action is available
- **THEN** the dialog opens with that unit preselected

#### Scenario: Structure tree selection
- **WHEN** the user selects one or more units in the structure tree and chooses invite
- **THEN** the dialog opens with the selected units
- **THEN** units outside the user's community are not selectable

#### Scenario: Single unit
- **WHEN** only one unit is selected
- **THEN** the flow behaves like the single-unit invitation

### Requirement: Acceptance completes the profile

A new user SHALL complete their profile while accepting.

#### Scenario: Required data
- **WHEN** the invitee has no account and submits the accept form
- **THEN** name and password are required
- **THEN** the password has at least 8 characters

#### Scenario: Optional profile data
- **WHEN** the invitee provides phone or document
- **THEN** the values are stored on the person record
- **THEN** skipping them does not block acceptance

#### Scenario: Invalid profile data
- **WHEN** the phone or document has an invalid format
- **THEN** the response has status 400
- **THEN** the page shows the error next to the field

#### Scenario: Existing account
- **WHEN** the email already has an account
- **THEN** the page asks to log in instead of creating a second account
- **THEN** after login the memberships are added to the existing account

### Requirement: Pending invitations show their units

The invitation list SHALL expose the scope covered by each invitation.

#### Scenario: List columns
- **WHEN** an authorized user opens the invitations list
- **THEN** each row shows email, role, community, units and status
- **THEN** pending invitations can be resent or revoked

