## Purpose

User and membership management, including scoped roles and profile endpoints.
## Requirements
### Requirement: List users
The API SHALL provide a `GET /api/users` endpoint accessible to `org_admin` and
`community_admin`, returning users with their memberships scoped to the caller.

#### Scenario: Org admin lists users
- **WHEN** an `org_admin` makes a GET request to `/api/users`
- **THEN** the response contains users with at least one membership in the admin's
  organization
- **THEN** each user includes their membership role and community

#### Scenario: Community admin lists users
- **WHEN** a `community_admin` makes a GET request to `/api/users`
- **THEN** only users with a membership in their community are returned

#### Scenario: Filter by community
- **WHEN** a request includes `?communityId=<uuid>`
- **THEN** only users with a membership in that community are returned
- **THEN** the community must belong to the caller's organization

#### Scenario: Non-admin cannot list users
- **WHEN** an operator makes a GET request to `/api/users`
- **THEN** the response has status 403

#### Scenario: Pagination support
- **WHEN** an admin requests `/api/users?page=1&pageSize=10`
- **THEN** the response contains `{ data: [...], total, page, pageSize }`

### Requirement: Create user

The API SHALL provide a `POST /api/users` endpoint for admins to create a global user
and an initial membership, subject to the role assignment policy. The account SHALL be
created in an inactive state: the admin no longer chooses the password, and the person
receives a single-use activation link to set it.

#### Scenario: Admin creates user with membership
- **WHEN** an `org_admin` makes a POST request with `{ email, name, role,
  communityId?, locationUnitId? }`
- **THEN** a global user is created with an unusable random password hash
- **THEN** a membership is created in the admin's organization with the given role and
  scope
- **THEN** the response has status 201 with the user and membership (without
  `password_hash`)
- **THEN** the response includes `emailSent` and, when delivery failed, the
  `activationUrl` exactly once

#### Scenario: Password is not accepted from the admin
- **WHEN** a request includes `password`
- **THEN** the value is ignored; the admin cannot set the account password

#### Scenario: Occupant requires location unit
- **WHEN** an admin creates an `owner`, `tenant` or `resident`
- **THEN** `locationUnitId` is required
- **THEN** the location must be a leaf in the selected community

#### Scenario: Platform admin creates org_admin
- **WHEN** a platform admin creates a user with `role = 'org_admin'`
- **THEN** the assignment is allowed

#### Scenario: Org admin cannot create org_admin
- **WHEN** an `org_admin` tries to create a user with `role = 'org_admin'`
- **THEN** the response has status 403

#### Scenario: Community admin cannot create org_admin or community_admin
- **WHEN** a `community_admin` tries to create a user with `role = 'org_admin'` or
  `role = 'community_admin'`
- **THEN** the response has status 403

#### Scenario: Community admin creates community role
- **WHEN** a `community_admin` creates an `operator`, `guard`, `owner`, `tenant`,
  `resident`, or `staff` in their community
- **THEN** the assignment is allowed

#### Scenario: Duplicate email
- **WHEN** an admin tries to create a user with an email that already exists
- **THEN** the response has status 409

#### Scenario: Invalid role
- **WHEN** a request includes an invalid role value
- **THEN** the response has status 400 with validation error

#### Scenario: Invalid scope for role
- **WHEN** a request creates an operational role without `communityId`
- **THEN** the response has status 400 with a scope validation error

### Requirement: Get user by ID
The API SHALL provide a `GET /api/users/:id` endpoint accessible to admins and the
user themselves, returning the user with their visible memberships.

#### Scenario: Admin views any user
- **WHEN** an admin requests a user by ID that belongs to their organization
- **THEN** the response contains the user (without password_hash) and their memberships
  within the admin's scope

#### Scenario: User views own profile
- **WHEN** a user requests their own ID
- **THEN** the response contains their profile and all their memberships

#### Scenario: User views other user
- **WHEN** a non-admin user requests another user's ID
- **THEN** the response has status 403

#### Scenario: User not found or out of scope
- **WHEN** a request is made for a non-existent user or a user outside the caller's
  organization
- **THEN** the response has status 404

### Requirement: Update user
The API SHALL provide a `PATCH /api/users/:id` endpoint for admins to update global
user details.

#### Scenario: Admin updates user
- **WHEN** an admin patches `{ name, active }` for a user in their organization
- **THEN** the user is updated
- **THEN** the response has status 200 with the updated user

#### Scenario: Cannot change email
- **WHEN** a PATCH includes an `email` field
- **THEN** the email field is ignored (email is immutable after creation)

#### Scenario: Cannot update user from another organization
- **WHEN** an admin tries to update a user with no membership in their organization
- **THEN** the response has status 404 (not found — don't leak existence)

### Requirement: Get current user profile
The API SHALL provide a `GET /api/me` endpoint for any authenticated user, returning
the user profile and membership context.

#### Scenario: Authenticated user sees their profile
- **WHEN** any authenticated user makes a GET request to `/api/me`
- **THEN** the response contains their profile (id, email, name, isPlatformAdmin,
  active) and their active membership context

#### Scenario: Unauthenticated request
- **WHEN** a request is made without a valid token
- **THEN** the response has status 401

### Requirement: Change password
The API SHALL provide a `PATCH /api/me/password` endpoint for password changes.

#### Scenario: Successful password change
- **WHEN** an authenticated user sends `{ currentPassword, newPassword }` with correct current password
- **THEN** the password is updated with a new bcrypt hash
- **THEN** the response has status 200

#### Scenario: Wrong current password
- **WHEN** the current password is incorrect
- **THEN** the response has status 401 with message "Current password is incorrect"

### Requirement: Manage memberships
The API SHALL provide endpoints to manage user memberships within the caller's scope,
subject to the role assignment policy.

#### Scenario: Create membership
- **WHEN** an `org_admin` posts `{ userId, role, communityId?, unitId? }` for their
  organization
- **THEN** a membership is created with `status = 'active'`
- **THEN** the response has status 201 with the membership

#### Scenario: Update membership role
- **WHEN** an `org_admin` patches a membership's `role` or `status`
- **THEN** the change is persisted
- **THEN** the affected user's existing tokens for that context are rejected

#### Scenario: Community admin scope
- **WHEN** a `community_admin` creates or updates a membership
- **THEN** they can only manage memberships of their own community
- **THEN** attempts outside their community return status 403

#### Scenario: Community admin cannot escalate role
- **WHEN** a `community_admin` creates or updates a membership to `org_admin` or
  `community_admin`
- **THEN** the response has status 403

#### Scenario: Deactivate membership
- **WHEN** a membership is patched to `status = 'inactive'`
- **THEN** the user can no longer obtain a token for that context
- **THEN** the user record remains active

### Requirement: Person and account APIs

The API SHALL expose people and accounts separately.

#### Scenario: Create person
- **WHEN** an authorized user creates a person
- **THEN** the person is created or reused by document/email

#### Scenario: Create account
- **WHEN** an authorized user creates an account for a person
- **THEN** the account is created with a hashed password and unique email

#### Scenario: Update person
- **WHEN** an authorized user updates names, document, phone or contact email
- **THEN** the person is updated and audited

#### Scenario: Deactivate
- **WHEN** a person/account is deactivated
- **THEN** login is blocked but history remains

### Requirement: Remove a membership

The API SHALL allow an authorized admin to delete a membership permanently, while the
person, the account and the historical records are preserved.

#### Scenario: Delete an inactive membership

- **WHEN** an admin deletes a membership of their scope with `status = 'inactive'`
- **THEN** the row is removed
- **THEN** the response has status 200 with `{ deleted: true }`
- **THEN** a `membership.deleted` event is recorded with person, role and community

#### Scenario: Delete an active membership

- **WHEN** an admin deletes an active membership of their scope
- **THEN** the row is removed
- **THEN** the user can no longer obtain a token for that context

#### Scenario: Person and history survive

- **WHEN** the membership is deleted
- **THEN** the person, the account, the bitácora and the passes of that person remain

#### Scenario: Role policy applies

- **WHEN** a `community_admin` deletes a membership of their community whose role they
  cannot assign
- **THEN** the response has status 403

#### Scenario: Organization admin cleans a stale organization admin

- **WHEN** an `org_admin` deletes another active `org_admin` membership and at least one
  other active `org_admin` remains in the organization
- **THEN** the row is removed
- **THEN** the organization keeps at least one active administrator

#### Scenario: Last organization admin

- **WHEN** an admin deletes the only active `org_admin` membership of an organization
- **THEN** the response has status 409 with code `last_org_admin`

#### Scenario: Own active membership

- **WHEN** an admin deletes the membership that is their own active context
- **THEN** the response has status 409 with code `own_active_membership`

#### Scenario: Open shift

- **WHEN** the person of the membership has an open shift in that community
- **THEN** the response has status 409 with code `open_shift`
- **THEN** the admin can force-close the shift and retry

#### Scenario: Out of scope or missing

- **WHEN** the membership does not exist or is outside the actor scope
- **THEN** the response has status 404

#### Scenario: Platform administrator

- **WHEN** a platform administrator calls the delete endpoint
- **THEN** the response has status 403
- **THEN** the membership is not removed

### Requirement: Account activation for admin-created users

A user created directly by an administrator SHALL set their own password through a
single-use activation link.

#### Scenario: Activation link
- **WHEN** the user is created
- **THEN** a single-use token is issued and stored only as a hash
- **THEN** it expires after 60 minutes
- **THEN** the email explains that the account was created and links to the
  set-password page

#### Scenario: Delivery failure
- **WHEN** the email provider is not configured or fails
- **THEN** the user and membership are still created
- **THEN** the response returns `emailSent: false` and the activation link once
- **THEN** the link is never retrievable again

#### Scenario: Set password
- **WHEN** the person opens the link and submits a password of at least 8 characters
- **THEN** the account password is updated with a bcrypt hash
- **THEN** the token is marked as used
- **THEN** the person can log in with the new password

#### Scenario: Weak or expired password
- **WHEN** the password has fewer than 8 characters
- **THEN** the response has status 400
- **WHEN** the token is expired or already used
- **THEN** the response has status 410

#### Scenario: Cannot log in before activation
- **WHEN** the person tries to log in before setting a password
- **THEN** the credentials are rejected

#### Scenario: Resend activation
- **WHEN** an admin resends the activation for an account that never set a password
- **THEN** a new token is issued and the previous one is invalidated
- **THEN** the new link is returned once and the email is sent
- **WHEN** the account already set a password
- **THEN** the response has status 409

#### Scenario: Scope of resend
- **WHEN** an admin resends activation for a user outside their organization or
  community
- **THEN** the response has status 403

#### Scenario: Audit
- **WHEN** an activation is sent, resent or completed
- **THEN** an event is recorded with the account id, actor and result

