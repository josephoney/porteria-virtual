## ADDED Requirements

### Requirement: Push permission and token

The app SHALL register for push notifications once the backend exposes
`/api/me/push-devices`.

#### Scenario: Permission granted
- **WHEN** the resident grants notification permission
- **THEN** the app obtains the Expo Push Token and registers it with
  `POST /api/me/push-devices` using `platform = 'expo'`

#### Scenario: Permission denied
- **WHEN** the resident denies permission
- **THEN** no token is registered and the app keeps working with in-app notices
- **THEN** the app does not ask again on every launch

#### Scenario: Token refresh
- **WHEN** Expo rotates the token
- **THEN** the app registers the new token and deactivates the old one

#### Scenario: Sign out
- **WHEN** the resident signs out
- **THEN** the device is removed from `/api/me/push-devices`
- **THEN** the device stops receiving pushes for that account

### Requirement: Notification list

The app SHALL show the resident's notifications.

#### Scenario: List
- **WHEN** the resident opens the notification list
- **THEN** the app lists notifications ordered by date, grouped by day, with read and
  unread state
- **THEN** the text is readable at the app's minimum body size

#### Scenario: Mark as read
- **WHEN** the user opens a notification
- **THEN** the app marks it as read
- **THEN** the change persists after restarting the app

#### Scenario: Mark all as read
- **WHEN** the user taps "marcar todas como leídas"
- **THEN** every unread notification becomes read

#### Scenario: Foreground update
- **WHEN** a notification arrives while the app is open
- **THEN** the list and the badge update without a manual refresh

#### Scenario: Empty state
- **WHEN** the resident has no notifications
- **THEN** the app shows an empty state that explains what will appear there

### Requirement: Unread badge

The app SHALL show the unread count in the header.

#### Scenario: Unread notifications
- **WHEN** there are unread notifications
- **THEN** the bell shows a badge with the count
- **THEN** the badge updates when a notification is read

#### Scenario: Guard mode
- **WHEN** the signed in person is a guard
- **THEN** the bell is hidden and their alerts live in the Turno tab

### Requirement: Pass notifications

The app SHALL display pass entry, exit, rejection and missing-exit notifications.

#### Scenario: Entry
- **WHEN** a pass entry is confirmed
- **THEN** the resident receives a notification with the visitor name and the plate if
  present

#### Scenario: Missing exit
- **WHEN** a missing-exit alert is created
- **THEN** the resident receives a notification with the pass and the expected time

#### Scenario: Rejection
- **WHEN** a guard rejects an entry
- **THEN** the resident receives a notification that explains the pass stays active

### Requirement: Deep links

Notifications SHALL open the related screen.

#### Scenario: Pass notification
- **WHEN** the user taps a pass notification
- **THEN** the app opens that pass detail

#### Scenario: Shift alert
- **WHEN** the user taps a shift alert
- **THEN** the app opens the Turno tab of the guard

#### Scenario: No session
- **WHEN** the user taps a notification without an active session
- **THEN** the app signs in first and then opens the destination
