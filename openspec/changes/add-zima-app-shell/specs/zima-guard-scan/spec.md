## ADDED Requirements

### Requirement: Guard tab split

The guard mode SHALL split its content into Inicio, Turno, Accesos and Comunicación
instead of one scrolling screen.

#### Scenario: Inicio without shift history

- **WHEN** the guard opens Inicio
- **THEN** the app shows the community, the access point, the shift state and its duration
- **AND** it offers one primary action: start the shift or open the scanner
- **AND** the shift history is not rendered there

#### Scenario: Turno

- **WHEN** the guard opens Turno
- **THEN** the app shows the access point selector and the start action when no shift is
  open
- **AND** it shows change access point, end shift and the shift history when a shift is
  open

#### Scenario: Accesos

- **WHEN** the guard has an open shift and opens Accesos
- **THEN** the app shows the scan action, the cédula verification and the activity of the
  current shift
- **AND** the activity keeps the newest movement first

#### Scenario: Accesos without a shift

- **WHEN** the guard opens Accesos without an open shift
- **THEN** the app explains that the shift must start first
- **AND** it offers an action that leads to Turno
- **AND** the scanner is not rendered

#### Scenario: Comunicación

- **WHEN** the guard opens Comunicación
- **THEN** the app states that communication with the control center is not available yet
- **AND** the panic action is visible, disabled and explained
- **AND** no request is sent anywhere

## MODIFIED Requirements

### Requirement: Camera on demand

The scanner SHALL keep the camera off until the guard asks for it.

#### Scenario: Entering the shift does not open the camera

- **WHEN** the guard has an open shift
- **THEN** the Accesos tab shows the "Escanear QR" action and no camera preview
- **AND** the camera is not mounted, so the device does not hold it

#### Scenario: Open the camera

- **WHEN** the guard taps "Escanear QR"
- **THEN** the app requests camera permission if it was not granted yet
- **AND**, once granted, mounts the camera preview in the scan section

#### Scenario: Cancel the camera

- **WHEN** the camera preview is open
- **THEN** a "Cancelar" action is available next to it
- **AND** tapping it unmounts the camera and returns to the closed state
- **AND** the section is ready to open the camera again

#### Scenario: Permission denied

- **WHEN** the guard denies camera permission
- **THEN** the app explains that the camera is needed and does not mount it
- **AND** the cédula verification stays available as the alternative

#### Scenario: Camera closes after a scan

- **WHEN** a scan returns an authorization, a denial, or an error
- **THEN** the camera is unmounted
- **AND** it does not reopen on its own

### Requirement: Camera permission

The guard mode SHALL request camera permission before scanning.

#### Scenario: Permission granted

- **WHEN** the guard opens the scanner for the first time
- **THEN** the app requests camera permission and opens the camera

#### Scenario: Permission denied

- **WHEN** the guard denies camera permission
- **THEN** the app shows an explanation and offers the cédula verification

## REMOVED Requirements

### Requirement: Manual token without the camera

**Reason**: la app no tiene campo de token manual y no es una acción que el guardia use en
portería; la verificación alternativa en el flujo real es la cédula, que ya está
implementada en `IdentityCheck`.

**Migration**: cuando la cámara no está disponible, la pestaña Accesos ofrece la
verificación por cédula (escaneo o número). No hay datos ni clientes que dependan del
campo de token.

### Requirement: Collapsible guard sections

**Reason**: las listas que se colapsaban ya no comparten pantalla. El historial de turnos
vive en Turno y la actividad del turno en curso vive en Accesos, así que un encabezado
colapsable solo escondía contenido de la pestaña que el guardia abrió para verlo.

**Migration**: el historial y la actividad se muestran directamente en su pestaña; se
mantiene `CollapsibleSection` como componente para el formulario de pase.
