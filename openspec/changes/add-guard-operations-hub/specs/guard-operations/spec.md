## ADDED Requirements

### Requirement: Admin guard operations page

The `/guard` page SHALL present an admin operations view scoped by community and
access point, in addition to the guard's own panel.

#### Scenario: Selectores

- **WHEN** un `org_admin` abre `/guard`
- **THEN** ve el selector de comunidad y el de acceso
- **WHEN** un `community_admin` abre `/guard`
- **THEN** ve solo el selector de acceso de su comunidad
- **THEN** la selección de acceso se conserva en la URL

#### Scenario: Sin acceso

- **WHEN** no hay un acceso seleccionado
- **THEN** se muestra un estado vacío con el selector
- **THEN** no se consulta roster ni bitácora

#### Scenario: Acceso inactivo

- **WHEN** el acceso seleccionado se desactiva
- **THEN** la selección se limpia y se avisa al usuario

### Requirement: Daily guard roster

The admin view SHALL list the guards of the selected access for the current local
day, with active guards first.

#### Scenario: Asignados y relevos

- **WHEN** el roster se calcula
- **THEN** incluye los guardias con puesto asignado en ese acceso
- **THEN** incluye los guardias que trabajaron hoy en ese acceso aunque no estén
  asignados, con la etiqueta «Relevo»

#### Scenario: Activo

- **WHEN** un guardia tiene un segmento abierto en el acceso
- **THEN** aparece primero con el badge «Activo»
- **THEN** se muestra la hora de entrada
- **WHEN** el turno empezó antes de la medianoche local
- **THEN** se muestra también la fecha de entrada

#### Scenario: Inactivo

- **WHEN** un guardia está asignado pero no tiene turno hoy
- **THEN** aparece como «Sin turno hoy»
- **WHEN** está en turno en otro acceso
- **THEN** aparece como «En otro acceso»

#### Scenario: Orden

- **WHEN** hay activos e inactivos
- **THEN** los activos van primero por hora de entrada descendente
- **THEN** los inactivos van después por nombre

#### Scenario: Sin guardias

- **WHEN** el acceso no tiene guardias asignados ni turnos hoy
- **THEN** el roster muestra un estado vacío

#### Scenario: Badge animado

- **WHEN** el badge «Activo» se muestra
- **THEN** tiene una animación suave de respiración
- **WHEN** el sistema pide `prefers-reduced-motion`
- **THEN** el badge queda estático

### Requirement: Guard detail

The admin SHALL open a guard's detail from any roster row, active or not.

#### Scenario: Datos del guardia

- **WHEN** el admin abre el detalle
- **THEN** ve nombre y apellido completos, cédula, teléfono, correo, RH, jefe
  (nombre y teléfono) y contacto de emergencia (nombre y teléfono)
- **THEN** los campos sin dato se muestran como `—`

#### Scenario: Turno del guardia

- **WHEN** el guardia tiene un turno hoy
- **THEN** el detalle muestra acceso, entrada, duración y estado
- **THEN** muestra los turnos de hoy de esa persona en el acceso

#### Scenario: Visibilidad

- **WHEN** un guardia abre su propio panel
- **THEN** puede ver su perfil
- **THEN** no ve el perfil de otros guardias

### Requirement: Guard profile data

The system SHALL store the guard's RH, supervisor and emergency contact.

#### Scenario: Perfil incompleto

- **WHEN** el guardia no tiene perfil o le faltan campos
- **THEN** el detalle muestra `—` y un aviso suave para completarlo

#### Scenario: Edición

- **WHEN** un admin edita el perfil
- **THEN** se guarda `updated_by_person_id` y `updated_at`
- **THEN** se emite un evento de auditoría sin los valores sensibles
- **WHEN** el guardia edita su propio perfil
- **THEN** solo puede cambiar los campos de contacto, no su puesto

#### Scenario: Datos sensibles

- **WHEN** el roster se devuelve
- **THEN** no incluye RH ni contactos de emergencia
- **THEN** esos datos solo viajan en el detalle autorizado
