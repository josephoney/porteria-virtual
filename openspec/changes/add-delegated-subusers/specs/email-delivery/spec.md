## ADDED Requirements

### Requirement: Transactional email through the outbox

Email SHALL be delivered asynchronously through the event outbox.

#### Scenario: Request an email
- **WHEN** a feature needs to send an email
- **THEN** it publishes `email.requested` with `topic = 'email'` and the template data
- **THEN** the HTTP request finishes without waiting for the provider

#### Scenario: Delivery
- **WHEN** the email worker consumes the event
- **THEN** it renders the template and calls the configured provider
- **THEN** the event is marked done only after the provider accepts it

#### Scenario: Retry
- **WHEN** the provider fails
- **THEN** the event is retried with backoff
- **THEN** repeated failures end in the dead-letter state

### Requirement: Invitation email

The invitation email SHALL carry the acceptance link and the unit name.

#### Scenario: Content
- **WHEN** an invitation is sent
- **THEN** the email states the community, the unit and who invited
- **THEN** the email includes the acceptance link and its expiry

#### Scenario: No transport configured
- **WHEN** no email transport is configured
- **THEN** the invitation is still created
- **THEN** the response reports `email_unavailable` and the interface offers the link to
  share manually

### Requirement: Email failures are visible

Delivery failures SHALL be observable.

#### Scenario: Failure recorded
- **WHEN** an email ends in the dead-letter state
- **THEN** the failure is logged with the event id and the reason
- **THEN** the invitation keeps its pending state so it can be resent
