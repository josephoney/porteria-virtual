## MODIFIED Requirements

### Requirement: Scan photos

The system SHALL store an optional person photo, an optional vehicle photo and up to three extra
photos for an authorized entry.

#### Scenario: Subida de la foto de la persona

- **WHEN** el guardia dueño del escaneo sube una imagen JPEG de la persona
- **THEN** la imagen queda en el almacenamiento configurado
- **THEN** se registra la fila con `kind = 'person'`
- **THEN** el escaneo queda con evidencia

#### Scenario: Foto del vehículo

- **WHEN** el pase declara vehículo y el guardia sube su foto
- **THEN** se registra con `kind = 'vehicle'`

#### Scenario: Fotos extra

- **WHEN** el guardia toma una foto extra del escaneo
- **THEN** se registra una fila nueva con `kind = 'extra'` y su propia clave de objeto
- **THEN** la foto anterior se conserva: cada captura se suma a la evidencia del escaneo
- **THEN** puede sumar hasta tres por escaneo

#### Scenario: Recaptura

- **WHEN** se sube otra foto de persona o de vehículo para el mismo escaneo
- **THEN** reemplaza la anterior y se borra el objeto previo

#### Scenario: Sin evidencia

- **WHEN** el guardia confirma sin tomar fotos
- **THEN** el ingreso se registra igual
- **THEN** no se crea ninguna fila de foto

### Requirement: Validation

The system SHALL validate the size, the real image type, the extras limit and the scan before
storing.

#### Scenario: Tipo no permitido

- **WHEN** el archivo no es JPEG, PNG o WEBP
- **THEN** la respuesta es `400` con `code = unsupported_type`

#### Scenario: Tamaño

- **WHEN** la imagen supera 1 MB
- **THEN** la respuesta es `400` con `code = too_large`

#### Scenario: Escaneo ajeno o viejo

- **WHEN** el escaneo es de otro guardia, de otra comunidad o tiene más de 10 minutos
- **THEN** la respuesta es `403` o `409` según el caso
- **THEN** no se guarda nada

#### Scenario: Evidencia apagada

- **WHEN** la comunidad tiene `evidenceMode = 'off'`
- **THEN** la respuesta es `409` con `code = evidence_disabled`

#### Scenario: Límite de fotos extra

- **WHEN** el escaneo ya tiene tres fotos extra y el guardia sube otra
- **THEN** la respuesta es `409` con `code = extra_photos_limit`
- **THEN** no se guarda ni se borra ninguna foto

### Requirement: Dashboard evidence

The dashboard SHALL show the evidence in the bitácora detail, including the extra photos.

#### Scenario: Detalle con evidencia

- **WHEN** el administrador abre una entrada con escaneo
- **THEN** ve las miniaturas de persona, vehículo y extra que tenga el escaneo
- **THEN** cada miniatura se rotula por tipo ("Persona", "Vehículo", "Extra")
- **THEN** puede abrir cada una en un visor

#### Scenario: Sin evidencia

- **WHEN** la entrada no tiene fotos
- **THEN** no se muestra la sección

### Requirement: Capture controls

The capture screen SHALL offer flash and silent toggles, SHALL identify each photo by camera plus
subject icon without printed text, and SHALL keep the decision actions pinned at the foot of the
sheet.

#### Scenario: Flash y silencio

- **WHEN** el guardia abre la cámara de evidencia
- **THEN** puede alternar el flash y el modo silencio
- **THEN** la captura usa la configuración elegida
- **THEN** la preferencia se conserva para las capturas siguientes y al reabrir la app

#### Scenario: Fotos identificadas por íconos

- **WHEN** el guardia ve la pantalla de decisión
- **THEN** la foto de la persona se ofrece como una baldosa cuadrada con el ícono de cámara y el de
  persona
- **THEN** la foto del vehículo, cuando el pase lo declara, se ofrece como otra baldosa cuadrada
  con el ícono de cámara y el de vehículo
- **THEN** la evidencia extra se ofrece como una baldosa cuadrada con el ícono de cámara y el de
  más, con tres puntos que muestran cuántas fotos van
- **THEN** ninguna baldosa muestra texto y la etiqueta se conserva como nombre accesible
- **THEN** los íconos de cámara y sujeto ocupan la baldosa (36 px en una baldosa de 92 px), para
  reconocerse con el teléfono a media mano

#### Scenario: Tope de las extra

- **WHEN** el escaneo ya tiene tres fotos extra
- **THEN** la baldosa extra se muestra atenuada y no abre la cámara

#### Scenario: Sin desplazamiento

- **WHEN** el guardia ve la pantalla de decisión
- **THEN** las baldosas de foto comparten una fila y bajan de línea si no caben
- **THEN** los botones de registrar y denegar viven al pie de la hoja y se ven completos sin
  desplazar
- **THEN** el cierre comparte la fila con las insignias del resultado en vez de gastar una franja
  propia
- **THEN** el destino, los acompañantes, la evidencia y la novedad hacen scroll en el cuerpo
