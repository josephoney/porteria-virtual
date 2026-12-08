## ADDED Requirements

### Requirement: Unit member API

The API SHALL expose the unit, its members and its invitations.

#### Scenario: Read the unit
- **WHEN** a resident requests `GET /api/me/unit`
- **THEN** the response includes the unit, the community, the responsible and the members
- **THEN** the responsible is flagged so the interface can show the management actions

#### Scenario: Invite
- **WHEN** the responsible posts an email to `/api/me/unit/invitations`
- **THEN** the response includes the invitation, its expiry and whether the email left
- **THEN** the invitation can be resent or revoked by id

#### Scenario: Revoke a member
- **WHEN** the responsible calls `DELETE /api/me/unit/members/:id`
- **THEN** the member is revoked and the response reflects the new list

#### Scenario: Transfer the responsible
- **WHEN** the responsible calls `POST /api/me/unit/responsible/transfer`
- **THEN** the target becomes the responsible and the previous one becomes a member

#### Scenario: Passwordless access
- **WHEN** a person posts an email to `/api/auth/passwordless/request`
- **THEN** the response is always the same, whether or not the account exists
- **THEN** `/api/auth/passwordless/consume` returns a session for a valid token

#### Scenario: Out of scope
- **WHEN** a user manages members of a unit where they are not the responsible
- **THEN** the response is 403/404
