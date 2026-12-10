## MODIFIED Requirements

### Requirement: The guard can verify an authorization by document

The guard SHALL be able to find the authorizations of a visitor by the document registered on the
pass, when no QR is available, and SHALL recognize each scan action by its icon and its label.

#### Scenario: The order of the options

- WHEN the guard opens the scan screen
- THEN the primary action is scanning the QR of the pass
- AND scanning the identity card is offered next to it
- AND typing the document is offered last, behind a secondary control

#### Scenario: The actions carry an icon

- WHEN the guard sees the scan actions
- THEN "Escanear QR" shows the scan frame icon next to its label
- AND "Escanear cédula" shows the identity card icon next to its label
- AND "Ingresar cédula" shows the keypad icon next to its label
- AND the three keep their text: the icon accompanies the label instead of replacing it

#### Scenario: A valid document lists its authorizations

- WHEN the guard enters the document of a visitor with an active authorization
- THEN the app lists that authorization with the visitor name, the destination and the validity window
- AND the guard can confirm the entry from that list

#### Scenario: Expired authorizations are not offered

- WHEN the document belongs to a visitor whose authorization already expired or was revoked
- THEN the authorization does not appear in the list
- AND the guard sees a message that there is nothing to authorize

#### Scenario: Another community's authorization stays out

- WHEN the document belongs to a visitor authorized in a different community
- THEN the guard's search returns nothing
