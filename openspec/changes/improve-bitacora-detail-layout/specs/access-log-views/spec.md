## ADDED Requirements

### Requirement: Bitácora detail dialog

The dashboard SHALL present a movement's detail in a dialog organized by tabs, so
that notes, comments and evidence are reachable without scrolling through the
other sections.

#### Scenario: Resumen del movimiento

- **WHEN** se abre el detalle de un movimiento
- **THEN** la cabecera muestra el visitante, los badges de acción y resultado, la
  fecha, el acceso y la comunidad
- **THEN** la cabecera permanece visible mientras se cambia de pestaña

#### Scenario: Pestañas

- **WHEN** el diálogo está abierto
- **THEN** ofrece las pestañas Detalles, Novedades y comentarios y Evidencia
- **THEN** Detalles es la pestaña inicial
- **THEN** las pestañas de novedades y evidencia muestran su contador

#### Scenario: Novedades y comentarios sin pasar por las fotos

- **WHEN** el usuario abre «Novedades y comentarios»
- **THEN** ve la novedad del guardia, la lista de comentarios y el formulario para
  agregar uno
- **THEN** no tiene que desplazarse por la rejilla de datos ni por la evidencia

#### Scenario: Evidencia separada

- **WHEN** el usuario abre «Evidencia»
- **THEN** ve la galería y el visor de fotos del escaneo
- **WHEN** el movimiento no tiene fotos
- **THEN** ve un estado vacío y ningún visor

#### Scenario: Salida pendiente visible

- **WHEN** el movimiento tiene una alerta de salida pendiente
- **THEN** la alerta aparece al inicio de Detalles con su formulario de cierre
- **THEN** no queda oculta en otra pestaña

#### Scenario: Móvil

- **WHEN** el diálogo se abre en una pantalla angosta
- **THEN** ocupa el ancho disponible y las pestañas se pueden deslizar
- **THEN** el contenido se apila en una columna sin cortar textos
