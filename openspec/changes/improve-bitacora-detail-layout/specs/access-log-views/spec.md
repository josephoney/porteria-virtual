## ADDED Requirements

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
