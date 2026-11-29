# scan-photo-evidence Specification

## Purpose
TBD - created by archiving change add-scan-photo-evidence. Update Purpose after archive.
## Requirements
### Requirement: Scan photos

The system SHALL store an optional person photo and an optional vehicle photo for an
authorized entry.

#### Scenario: Subida de la foto de la persona

- **WHEN** el guardia dueño del escaneo sube una imagen JPEG de la persona
- **THEN** la imagen queda en el almacenamiento configurado
- **THEN** se registra la fila con `kind = 'person'`
- **THEN** el escaneo queda con evidencia

#### Scenario: Foto del vehículo

- **WHEN** el pase declara vehículo y el guardia sube su foto
- **THEN** se registra con `kind = 'vehicle'`

#### Scenario: Recaptura

- **WHEN** se sube otra foto del mismo tipo para el mismo escaneo
- **THEN** reemplaza la anterior y se borra el objeto previo

#### Scenario: Sin evidencia

- **WHEN** el guardia confirma sin tomar fotos
- **THEN** el ingreso se registra igual
- **THEN** no se crea ninguna fila de foto

### Requirement: Validation

The system SHALL validate the size, the real image type and the scan before storing.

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

### Requirement: Authenticated retrieval

The system SHALL serve photos only to authorized users of the community.

#### Scenario: Administrador

- **WHEN** un administrador de la comunidad pide el contenido
- **THEN** recibe la imagen

#### Scenario: Guardia

- **WHEN** el guardia pide una foto de un escaneo que no es suyo
- **THEN** la respuesta es `404`

#### Scenario: Otra organización

- **WHEN** el usuario no pertenece a la organización
- **THEN** la respuesta es `404`

#### Scenario: Sin URL pública

- **WHEN** se consulta el listado de fotos
- **THEN** solo devuelve metadatos y el id para pedir el contenido
- **THEN** no expone la clave de almacenamiento

### Requirement: Photo retention

The system SHALL delete photos after the configured retention window.

#### Scenario: Purga diaria

- **WHEN** una foto supera los 30 días
- **THEN** el job borra la fila y el objeto
- **THEN** el conteo queda en la bitácora del sistema

#### Scenario: Purga desactivada

- **WHEN** `PHOTO_RETENTION_ENABLED` es falso
- **THEN** el job no borra nada

#### Scenario: Foto inexistente

- **WHEN** se pide el contenido de una foto ya purgada
- **THEN** la respuesta es `404`

### Requirement: Dashboard evidence

The dashboard SHALL show the evidence in the bitácora detail.

#### Scenario: Detalle con evidencia

- **WHEN** el administrador abre una entrada con escaneo
- **THEN** ve las miniaturas de persona y vehículo
- **THEN** puede abrir cada una en un visor

#### Scenario: Sin evidencia

- **WHEN** la entrada no tiene fotos
- **THEN** no se muestra la sección

### Requirement: Capture controls

The capture screen SHALL offer flash and silent toggles and SHALL keep the decision
actions on one screen.

#### Scenario: Flash y silencio

- **WHEN** el guardia abre la cámara de evidencia
- **THEN** puede alternar el flash y el modo silencio
- **THEN** la captura usa la configuración elegida
- **THEN** la preferencia se conserva para las capturas siguientes y al reabrir la app

#### Scenario: Sin desplazamiento

- **WHEN** el guardia ve la pantalla de decisión
- **THEN** las dos fotos y los botones de registrar y denegar caben sin desplazar
- **THEN** las fotos se ofrecen en una sola línea con etiquetas cortas

