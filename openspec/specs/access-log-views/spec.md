# access-log-views Specification

## Purpose

Defines the dashboard views that surface access activity: a human-readable Bitacora per community entrance, a technical access history for diagnosis, operational reports derived from access and call activity, and the role-based navigation that makes each view reachable.
## Requirements
### Requirement: Bitacora legible

The dashboard SHALL expose a human-readable access log per community entrance.

#### Scenario: Access entry fields
- **WHEN** an access entry is shown in the Bitacora
- **THEN** it shows date, time, result/observation, person entering, vehicle, guard,
  authorizing person, destination section and destination unit
- **THEN** it identifies the community and the entrance/access point

#### Scenario: Result values
- **WHEN** an access entry is rendered
- **THEN** the result is one of authorized, denied, or code failure
- **THEN** the UI uses readable labels and badges instead of raw event codes

#### Scenario: Entrance and guards
- **WHEN** a community has one or more guards and entrances
- **THEN** the Bitacora can be filtered by community, entrance, guard, date and result
- **THEN** each entry is associated with the entrance where the access occurred

#### Scenario: Bitacora scope
- **WHEN** a guard or operator opens the Bitacora
- **THEN** only entries of their active community are shown
- **WHEN** a community_admin opens the Bitacora
- **THEN** only entries of their community are shown
- **WHEN** an org_admin opens the Bitacora
- **THEN** entries of their organization are shown
- **WHEN** a superadmin opens the Bitacora
- **THEN** entries across organizations are shown

#### Scenario: No raw JSON by default
- **WHEN** the Bitacora renders an entry
- **THEN** it shows human-readable fields
- **THEN** raw metadata is not the primary presentation

### Requirement: Historial tecnico

The dashboard SHALL expose a technical access history for diagnosis.

#### Scenario: Technical fields
- **WHEN** an entry is shown in the Historial
- **THEN** it includes all Bitacora fields plus organization, community, event id, actor,
  access point, code traceability, generation time, generation actor and usage time

#### Scenario: Code traceability
- **WHEN** an access code or QR is involved
- **THEN** the Historial shows when it was generated, who generated it, when it was used
  and the related event/error metadata

#### Scenario: Diagnosis
- **WHEN** an access fails because the code does not work
- **THEN** the Historial exposes the technical event and error details needed to
  diagnose the failure

#### Scenario: Historial scope
- **WHEN** a superadmin opens the Historial
- **THEN** entries across organizations and communities are shown
- **THEN** filters include organization, community, entrance, date, result and actor

#### Scenario: Historial access
- **WHEN** a guard, operator, community_admin or org_admin opens the Historial
- **THEN** the Historial is not offered in their navigation
- **THEN** a direct request is rejected with 403

### Requirement: Reportes operativos

The dashboard SHALL expose reports derived from access and call activity.

#### Scenario: Report visibility
- **WHEN** a guard, operator, community_admin or org_admin opens Reportes
- **THEN** they see metrics scoped to their community or organization

#### Scenario: Superadmin reports
- **WHEN** a superadmin opens Reportes
- **THEN** they can filter by organization and community

#### Scenario: Report periods
- **WHEN** the user selects daily, weekly or monthly
- **THEN** the report updates for that period and scope

### Requirement: Access log navigation

The access log views SHALL be reachable from the sidebar according to role.

#### Scenario: Guard and operator
- **WHEN** a guard or operator is in a tenant context
- **THEN** the sidebar shows Bitacora and Reportes under Analisis
- **THEN** it does not show Historial

#### Scenario: Community admin
- **WHEN** a community_admin is in a tenant context
- **THEN** the sidebar shows Bitacora and Reportes under Analisis
- **THEN** it does not show Historial

#### Scenario: Org admin
- **WHEN** an org_admin is in a tenant context
- **THEN** the sidebar shows Bitacora and Reportes under Analisis
- **THEN** it does not show Historial

#### Scenario: Superadmin
- **WHEN** a superadmin is in platform context
- **THEN** the sidebar shows Bitacora, Reportes and Historial under Analisis

### Requirement: Authorizer context in the log

The readable bitácora SHALL show where the authorizing person comes from, not only their name.

#### Scenario: List column

- **WHEN** an entry has an authorizer with a known unit
- **THEN** the «Autorizó» column shows `Nombre · Unidad`
- **WHEN** the unit is unknown
- **THEN** it shows the name and `—` for the unit

#### Scenario: Detail

- **WHEN** the entry detail is opened
- **THEN** it shows the authorizer's name, unit, document and phone
- **THEN** empty values are shown as `—`

#### Scenario: Common area and unit destination

- **WHEN** the pass destination is a common area or a unit
- **THEN** the authorizer context is the same: the person and their residence unit
- **THEN** the destination stays a separate field

### Requirement: Action badge in the observation column

The observation column SHALL identify the action with a colored badge next to the
existing summary.

#### Scenario: Entry

- **WHEN** the entry records an entry
- **THEN** the badge says «Ingresó» and is green

#### Scenario: Exit

- **WHEN** the entry records an exit
- **THEN** the badge says «Salió» and is blue

#### Scenario: Rejected

- **WHEN** the entry records a rejection or a denied scan
- **THEN** the badge says «Rechazado» and is red

#### Scenario: Other entries

- **WHEN** the entry is a shift, a manual entry or a comment
- **THEN** no action badge is shown
- **THEN** the summary keeps its place

### Requirement: Notes column with counters

The «Comentarios» column SHALL become «Notas», with three counters: comentarios,
novedades and fotos. Un comentario es una adición a un registro ya creado; una
novedad es el texto que el guardia escribe al crear el registro.

#### Scenario: Counters

- **WHEN** the row is rendered
- **THEN** it shows a post-it icon with the comment count
- **THEN** a newspaper icon with the novedades count
- **THEN** a camera icon with the photo count

#### Scenario: Tooltips

- **WHEN** the pointer rests on a counter
- **THEN** it reads «1 comentario» / «2 comentarios», «1 novedad» / «2 novedades»,
  «1 foto» / «2 fotos» according to the value
- **THEN** el tooltip de comentarios y el de novedades no se mezclan aunque ambos
  cuenten 1

#### Scenario: Zeros

- **WHEN** a counter is zero
- **THEN** it still renders the icon and `0`
- **THEN** the tooltip uses the plural form

#### Scenario: Detail

- **WHEN** the user opens the detail
- **THEN** the guard note, the comments and the evidence keep their sections

### Requirement: Bitácora detail dialog

The dashboard SHALL present a movement's detail in a dialog organized by tabs, so
that notes and comments are reachable without scrolling through the data grid, and
SHALL show the evidence inside the detail tab before the technical details.

#### Scenario: Resumen del movimiento

- **WHEN** se abre el detalle de un movimiento
- **THEN** la cabecera muestra el visitante, los badges de acción y resultado, la
  fecha, el acceso y la comunidad
- **THEN** la cabecera permanece visible mientras se cambia de pestaña

#### Scenario: Pestañas

- **WHEN** el diálogo está abierto
- **THEN** ofrece dos pestañas: Detalle y Novedades y comentarios
- **THEN** Detalle es la pestaña inicial
- **THEN** la pestaña de novedades muestra su contador

#### Scenario: Campos en una línea

- **WHEN** el detalle muestra un campo
- **THEN** la etiqueta y el valor van en la misma línea, con el formato «Campo: valor»
- **THEN** los valores largos se envuelven sin romper la rejilla de dos columnas

#### Scenario: Novedades y comentarios sin pasar por las fotos

- **WHEN** el usuario abre «Novedades y comentarios»
- **THEN** ve la novedad del guardia, la lista de comentarios y el formulario para
  agregar uno
- **THEN** no tiene que desplazarse por la rejilla de datos ni por la evidencia

#### Scenario: Evidencia en Detalle

- **WHEN** el usuario revisa la pestaña Detalle
- **THEN** después de Visitante y antes de Reglas ve la sección «Evidencia» con la
  galería y el visor de fotos
- **WHEN** el movimiento no tiene fotos
- **THEN** ve un estado vacío en esa sección
- **WHEN** la evidencia no se puede cargar
- **THEN** ve un mensaje de error en esa sección, sin que desaparezca

#### Scenario: Secciones enmarcadas

- **WHEN** el detalle muestra Acceso, Autorizador, Visitante, Evidencia y Reglas
- **THEN** cada sección va dentro de un borde redondeado propio

#### Scenario: Salida pendiente visible

- **WHEN** el movimiento tiene una alerta de salida pendiente
- **THEN** la alerta aparece al inicio de Detalle con su formulario de cierre
- **THEN** no queda oculta en otra pestaña

#### Scenario: Móvil

- **WHEN** el diálogo se abre en una pantalla angosta
- **THEN** ocupa el ancho disponible y las pestañas se pueden deslizar
- **THEN** el contenido se apila en una columna sin cortar textos
#### Scenario: Tipo de turno y usos

- **WHEN** el movimiento pertenece a un pase
- **THEN** «Tipo de turno» muestra «Solo entrada» o «Entrada y salida» (con
  «recurrente» cuando aplica)
- **THEN** «Usos» muestra los usos consumidos y el máximo (`1 de 2`)
- **THEN** el identificador del turno del guardia no aparece en la lectura rápida
  y queda en los detalles técnicos
#### Scenario: Punto de control

- **WHEN** el detalle muestra el punto de control
- **THEN** incluye guardia, acción («Ingreso aprobado», «Salida registrada» o
  «Ingreso rechazado» según el caso) y motivo
- **THEN** el resumen repetido del movimiento no se muestra en el detalle

#### Scenario: Autorizador con contacto

- **WHEN** el autorizador tiene datos de contacto
- **THEN** la sección Autorizador muestra nombre, unidad, teléfono y correo

### Requirement: Sortable and grouped bitácora

The readable bitácora SHALL let the user order the table by its columns and group
the entry and exit of the same pass, so an audit does not depend on the insertion
order.

#### Scenario: Orden por fecha

- **WHEN** el usuario hace clic en «Fecha» por primera vez
- **THEN** la tabla se ordena de la más reciente a la más antigua
- **WHEN** vuelve a hacer clic
- **THEN** el orden se invierte

#### Scenario: Orden alfabético

- **WHEN** el usuario hace clic en Persona, Guardia, Autorizó, Destino, Acceso o
  Comunidad
- **THEN** la tabla se ordena alfabéticamente por esa columna
- **WHEN** vuelve a hacer clic
- **THEN** el orden se invierte

#### Scenario: Indicador de orden

- **WHEN** hay una columna activa
- **THEN** su encabezado muestra una flecha con el sentido y `aria-sort` correcto
- **THEN** el resto de encabezados no muestra flecha

#### Scenario: Filtros y paginación

- **WHEN** el usuario filtra o cambia de página
- **THEN** el orden y la agrupación se conservan
- **THEN** el orden se aplica en el servidor, no solo a la página visible

#### Scenario: Agrupar usos apagado

- **WHEN** «Agrupar usos» está desmarcado
- **THEN** los movimientos aparecen en el orden elegido, sin emparejar

#### Scenario: Agrupar usos encendido, reciente primero

- **WHEN** «Agrupar usos» está marcado y el orden es descendente
- **THEN** la salida de un pase aparece seguida de su entrada
- **THEN** el par se ubica por su movimiento más reciente

#### Scenario: Agrupar usos encendido, antiguo primero

- **WHEN** «Agrupar usos» está marcado y el orden es ascendente
- **THEN** la entrada aparece seguida de su salida

#### Scenario: Salida pendiente

- **WHEN** un pase tiene entrada pero todavía no tiene salida
- **THEN** su entrada aparece como una fila suelta en la posición que le
  corresponde

#### Scenario: Agrupar cambia el orden activo

- **WHEN** el usuario activa «Agrupar usos» con otra columna ordenada
- **THEN** la tabla vuelve a ordenar por fecha, conservando el sentido
- **THEN** el encabezado de Fecha queda como columna activa
#### Scenario: Cada uso se enmarca

- **WHEN** «Agrupar usos» está activo y un par entrada/salida queda contiguo
- **THEN** solo esas dos filas llevan un borde más grueso y más oscuro que el resto
- **THEN** los movimientos sin pareja no se enmarcan
#### Scenario: Rechazo entre entrada y salida

- **WHEN** entre la entrada y la salida del mismo uso hay un intento rechazado
- **THEN** la entrada y la salida quedan juntas y enmarcadas
- **THEN** el rechazo se muestra aparte, sin enmarcar

### Requirement: Pass duration in the detail

The bitácora detail SHALL show how long the person stayed, computed from the entry
and exit of the same use.

#### Scenario: Uso cerrado

- **WHEN** el detalle corresponde a una salida con su entrada
- **THEN** «Duración» muestra la diferencia entre la salida y la entrada
- **THEN** se presenta en horas y minutos cuando aplica

#### Scenario: Solo en la salida

- **WHEN** el movimiento es una entrada (o un rechazo, novedad o turno)
- **THEN** «Duración» no se muestra

#### Scenario: Movimiento sin pase

- **WHEN** el movimiento es manual, de turno o un rechazo sin pase
- **THEN** «Duración» muestra `—`

#### Scenario: Ubicación

- **WHEN** se muestra la sección Acceso
- **THEN** «Duración» aparece al frente de «Acción»

### Requirement: Daily guard bitácora

The guard operations view SHALL show the access point's bitácora for the current
local day, resetting at midnight.

#### Scenario: Día local

- **WHEN** se abre la bitácora del guardia
- **THEN** se consultan los movimientos del acceso entre 00:00 y 23:59:59 de la
  zona horaria de la comunidad
- **THEN** los movimientos de días anteriores no aparecen

#### Scenario: Reinicio diario

- **WHEN** cambia el día local
- **THEN** la vista vuelve a consultar y arranca el nuevo día

#### Scenario: Contenido

- **WHEN** hay movimientos
- **THEN** se ven ingresos, salidas, denegaciones y eventos de inicio y fin de turno
- **THEN** los eventos de turno se pueden distinguir del flujo de visitantes

#### Scenario: Histórico intacto

- **WHEN** el admin consulta la bitácora general
- **THEN** sigue viendo el histórico completo, sin el filtro de hoy

### Requirement: Shift history section in Analysis

The Analysis section SHALL include a shift history below the access bitácora.

#### Scenario: Navegación

- **WHEN** el admin abre Análisis
- **THEN** ve «Bitácora de ingresos» y, debajo, «Turnos»
- **THEN** la sección respeta el alcance de la comunidad u organización

#### Scenario: Roles

- **WHEN** un `org_admin` o `community_admin` abre Análisis
- **THEN** puede entrar a «Turnos»
- **WHEN** un guardia u operador intenta entrar
- **THEN** no se le ofrece la sección

#### Scenario: Exportación

- **WHEN** el admin exporta desde la sección de turnos
- **THEN** obtiene CSV o PDF con los filtros activos

