## ADDED Requirements

### Requirement: Touch targets for one-handed use

Every touchable control SHALL be large enough to be used with one hand and without
precision.

#### Scenario: Minimum size
- **WHEN** a control is rendered
- **THEN** its touch area is at least 48 by 48 dp
- **THEN** nearby controls are separated by at least 8 dp

#### Scenario: Guard with one hand
- **WHEN** the guard uses the app standing, holding the phone with one hand
- **THEN** the primary actions of the shift and the scan are reachable in the lower half of
  the screen
- **THEN** no primary action requires a precise tap

### Requirement: Legibility for older residents

Text SHALL remain readable without zooming or guessing.

#### Scenario: Body text
- **WHEN** any screen renders body text
- **THEN** it uses at least 16 px
- **THEN** secondary text uses at least 15 px

#### Scenario: Contrast
- **WHEN** text is drawn over the background or a card
- **THEN** the contrast reaches AA
- **THEN** a state is never communicated by color alone: it also has a label or an icon

#### Scenario: Labels instead of symbols
- **WHEN** a control uses an icon
- **THEN** a visible text label accompanies it
- **THEN** the accessible name matches the visible label

### Requirement: Help on demand without repeating text

Screens SHALL keep their explanations available on demand and SHALL NOT print the same word
twice in a field.

#### Scenario: Duplicated label
- **WHEN** a field has a visible label
- **THEN** its placeholder does not repeat that label
- **THEN** the placeholder is empty or adds an example, a format or the empty state

#### Scenario: Explanation on demand
- **WHEN** a screen has a paragraph that explains a card, a group of fields or a setting
- **THEN** the explanation lives behind a "?" next to the title it explains
- **THEN** tapping it opens the help with the title and the text
- **THEN** the "?" touch area is at least 48 by 48 dp and its accessible name says what it
  explains

#### Scenario: Help inside a dense block
- **WHEN** the help lives inside a block that holds several controls, such as the advanced
  pass options
- **THEN** it opens as a small window without a close button
- **THEN** it closes when the person taps outside the window or presses the system back button
- **THEN** the screen reader reads the title and the text as one element and the escape gesture
  closes it

#### Scenario: Help on a switch
- **WHEN** a switch explains what it does and that explanation does not depend on the current state
- **THEN** the explanation sits behind the "?" of its label
- **THEN** only a notice whose text changes with the state stays visible

#### Scenario: Errors stay visible
- **WHEN** a validation error or a notice depends on the current state of the screen
- **THEN** it is visible without opening the help
- **THEN** the help never becomes the only place where a consequence is stated

### Requirement: Progressive disclosure of optional settings

Screens SHALL show the common fields first and hide the rest behind an explicit control.

#### Scenario: Default view
- **WHEN** a screen with optional settings opens
- **THEN** only the required fields and the primary action are visible
- **THEN** the optional block is closed and names what it contains

#### Scenario: Expand
- **WHEN** the person opens the optional block
- **THEN** the fields appear in place, without leaving the screen
- **THEN** the block can be closed again without losing the entered values
- **THEN** the control that opens it reads as a control: a bordered round chevron of at least
  32 dp, not a bare glyph

#### Scenario: Open block is framed
- **WHEN** the optional block is open
- **THEN** its frame is drawn in the primary color and the background is tinted
- **THEN** the chevron fills with the primary color
- **THEN** it is evident where the block starts and ends

#### Scenario: Configured summary
- **WHEN** the optional block is closed and has values
- **THEN** its header summarises what is configured

#### Scenario: Validation errors
- **WHEN** a field inside a closed block fails validation
- **THEN** the screen opens the block and shows the error next to the field
- **THEN** the error is visible without scrolling away from the primary action

### Requirement: One primary action per screen

Each screen SHALL have a single primary action.

#### Scenario: Single primary
- **WHEN** a screen renders
- **THEN** only one button uses the primary style
- **THEN** the other actions use secondary or ghost styles

#### Scenario: Disabled primary
- **WHEN** the primary action is disabled
- **THEN** the screen states what is missing to enable it
- **THEN** it does not leave a disabled button without explanation

### Requirement: Destructive actions are confirmed

Destructive actions SHALL ask for confirmation that names the action.

#### Scenario: Confirm
- **WHEN** the person triggers a destructive action
- **THEN** a dialog explains the consequence in one sentence
- **THEN** the confirming button names the action and the cancel button is explicit

#### Scenario: Consequence stated
- **WHEN** the destructive action has an irreversible effect
- **THEN** the dialog says what cannot be undone
- **THEN** the default focus stays on cancel
