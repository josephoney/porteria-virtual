## ADDED Requirements

### Requirement: Guard tab split

The guard mode SHALL split its content into Inicio, Turno, Accesos and Comunicación
instead of one scrolling screen.

#### Scenario: Inicio is informational

- **WHEN** the guard opens Inicio
- **THEN** the app starts with a greeting that names the guard
- **AND** it shows the shift state (open or closed, start time and duration), the community,
  the assigned access point with its type and direction, and the role
- **AND** it renders no action buttons: starting the shift, scanning and seeing the shift
  belong to Turno and Accesos
- **AND** it never claims "Sin comunidad asignada" when the membership has a community

#### Scenario: Turno

- **WHEN** the guard opens Turno
- **THEN** the app shows the access point selector with the assigned access point already
  selected and a start button that names the selected door ("Iniciar turno en <puerta>")
- **AND** with an open shift its only buttons are "Cambiar de acceso" and "Cerrar turno",
  followed by the shift history
- **AND** it does not offer the scanner, which belongs to Accesos
- **AND** there is no manual refresh button, because the tab reloads the shift on focus

#### Scenario: Accesos

- **WHEN** the guard has an open shift and opens Accesos
- **THEN** the app shows the scan action, the cédula verification and the activity of the
  current shift
- **AND** the activity keeps the newest movement first
- **AND** the activity refreshes by itself on focus and every 30 seconds while the tab is
  open, silently when a list is already visible
- **AND** there is no manual refresh button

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

### Requirement: Shift activity log

The guard SHALL see the movements registered during the open shift, and only those, and the list SHALL update without the guard refreshing it by hand.

El registro es de la base. La app no lo guarda localmente: al cerrar el turno la sección
desaparece y el historial completo queda disponible en el dashboard.

El canal es el mismo que usa el panel del admin: `/api/bitacora/stream` empuja un aviso
cuando la fila entra en la base y la app recarga la actividad del turno en cuanto llega. El
sondeo cada 30 s queda como respaldo para cuando el stream no puede mantenerse abierto.

#### Scenario: List the movements of the shift

- **WHEN** the guard has an open shift
- **THEN** the app lists the bitácora entries with that `shiftId`
- **AND** each row shows the time, the visitor, the movement (ingreso, egreso o rechazo)
  and the destination
- **AND** the newest movement appears first

#### Scenario: Live update without a manual refresh

- **WHEN** a movement lands in the bitácora of the community while the guard has the Accesos
  tab visible with an open shift
- **THEN** the activity list reloads and shows it without the guard tapping anything
- **AND** a burst of entries triggers a single reload
- **AND** the stream stays open only while the tab is visible and reconnects on its own when
  it drops
- **AND** a stream that answers 401 renews the session instead of retrying the same token

#### Scenario: Empty activity

- **WHEN** the open shift has no movements yet
- **THEN** the app shows an empty state inside the section
- **AND** the scan section stays available

#### Scenario: Closing the shift hides the activity

- **WHEN** the guard ends the shift
- **THEN** the activity section is no longer rendered
- **AND** the app returns to the start-shift state
- **AND** the entries are not deleted: they remain in the bitácora for the dashboard

#### Scenario: Refresh after a decision

- **WHEN** the guard confirms or rejects a scan
- **THEN** the activity list reloads and shows the new movement without navigating
- **AND** a denied scan appears with its rejection reason

#### Scenario: Activity survives an app restart

- **WHEN** the guard closes and reopens the app while the shift is still open
- **THEN** the activity list is rebuilt from the server
- **AND** it shows the same movements

#### Scenario: Activity fails to load

- **WHEN** the bitácora request fails
- **THEN** the section shows the error and a retry action
- **AND** the scanner keeps working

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
