## ADDED Requirements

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
