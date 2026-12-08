## ADDED Requirements

### Requirement: Notification bell

The dashboard SHALL show the unread notification count in the user menu.

#### Scenario: Unread count
- **WHEN** the signed in user has unread notifications
- **THEN** the bell shows the count
- **THEN** the count updates in real time when a notification arrives

#### Scenario: No notifications
- **WHEN** the user has no notifications
- **THEN** the bell shows no badge
- **THEN** opening it shows an empty state instead of a fixed placeholder sentence

### Requirement: Notification center

The dashboard SHALL list the user's notifications.

#### Scenario: List
- **WHEN** the user opens the notification center
- **THEN** the list shows the most recent first with type, visitor, unit and time
- **THEN** unread notifications are visually distinguished

#### Scenario: Mark as read
- **WHEN** the user opens a notification or marks it as read
- **THEN** the notification becomes read and the badge decreases

#### Scenario: Mark all as read
- **WHEN** the user chooses "marcar todas como leídas"
- **THEN** every unread notification of that user becomes read

#### Scenario: Navigate
- **WHEN** the notification references a pass or a bitácora entry
- **THEN** selecting it opens the related screen

### Requirement: Notification preferences

The dashboard SHALL let the user configure notification preferences.

#### Scenario: Per type
- **WHEN** the user disables a non-critical type
- **THEN** new notifications of that type are not created for that user
- **THEN** critical types such as a missing exit or a panic alert are not disabled

#### Scenario: Quiet hours
- **WHEN** the user configures quiet hours
- **THEN** non-critical notifications inside that window are suppressed
- **THEN** the window is evaluated in the community timezone
