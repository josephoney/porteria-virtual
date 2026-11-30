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

#### Scenario: Operador

- **WHEN** el rol operador existe en el sistema
- **THEN** queda fuera de esta vista por ahora
- **THEN** no se le ofrecen selectores ni permisos nuevos

### Requirement: Daily guard roster

The admin view SHALL list the guards assigned to the selected access for the
current local day, with active guards first.

#### Scenario: Solo asignados

- **WHEN** el roster se calcula
- **THEN** incluye únicamente los guardias con puesto asignado en ese acceso
- **THEN** no inventa filas para guardias sin asignación

#### Scenario: Activo

- **WHEN** un guardia tiene un segmento abierto en el acceso
- **THEN** aparece primero con el badge «Activo»
- **THEN** se muestra la hora de entrada
- **WHEN** el turno empezó antes de la medianoche local
- **THEN** se muestra también la fecha de entrada

#### Scenario: Inactivo

- **WHEN** un guardia está asignado pero no tiene turno hoy
- **THEN** aparece como «Sin turno hoy»
- **WHEN** su turno abierto está en otro acceso
- **THEN** aparece como «En otro acceso»

#### Scenario: Turno cerrado

- **WHEN** el guardia ya cerró su turno hoy
- **THEN** se muestra la hora de entrada y la de salida

#### Scenario: Orden

- **WHEN** hay activos e inactivos
- **THEN** los activos van primero por hora de entrada descendente
- **THEN** los inactivos van después por nombre

#### Scenario: Sin guardias

- **WHEN** el acceso no tiene guardias asignados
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

### Requirement: Guard profile lifecycle

The system SHALL capture the guard's profile from the invitation onward, without
blocking the account creation.

#### Scenario: Invitación

- **WHEN** el guardia acepta la invitación
- **THEN** crea su cuenta con correo y contraseña
- **THEN** no se le exigen datos adicionales en ese momento

#### Scenario: Primer ingreso

- **WHEN** el guardia entra por primera vez sin nombre
- **THEN** se le pide nombre y apellido antes de operar
- **THEN** se le sugiere completar teléfono, RH, jefe y emergencia
- **THEN** puede posponer el resto

#### Scenario: Edición del guardia

- **WHEN** el guardia entra a su perfil
- **THEN** puede completar o corregir sus datos en cualquier momento

#### Scenario: Edición del administrador

- **WHEN** un `community_admin` u `org_admin` edita el usuario
- **THEN** puede editar los mismos datos del perfil
- **THEN** se registra `updated_by_person_id` y `updated_at`

#### Scenario: Datos sensibles

- **WHEN** el roster se devuelve
- **THEN** no incluye RH ni contactos de emergencia
- **THEN** esos datos solo viajan en el detalle autorizado
