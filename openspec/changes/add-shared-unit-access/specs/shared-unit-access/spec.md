## ADDED Requirements

### Requirement: Shared usage kind on terminal units

The system SHALL let a terminal location unit (a node without children, at any level) be
marked as shared (uso común) and SHALL keep the distinction in every read model.

#### Scenario: Marcar un nodo terminal como uso común

- **WHEN** un administrador marca como `shared` un nodo sin hijos
- **THEN** la unidad queda con `usageKind = 'shared'`
- **THEN** deja de ofrecerse como vivienda para residentes e invitaciones
- **THEN** puede ser destino de pases aunque no sea la hoja de la rama

#### Scenario: Solo nodos terminales

- **WHEN** se intenta marcar como común un nodo con hijos
- **THEN** la respuesta es `400` con `code = unit_has_children`
- **THEN** el nodo queda sin cambios

#### Scenario: Hijos de una zona común

- **WHEN** se intenta crear un hijo bajo una zona común
- **THEN** la respuesta es `400` con `code = shared_unit_cannot_have_children`
- **THEN** se pide marcarla como privada primero

#### Scenario: Unidad común con residentes

- **WHEN** la unidad tiene residentes asignados
- **THEN** la respuesta es `409` con `code = shared_unit_has_residents`
- **THEN** se pide desvincularlos primero

#### Scenario: Volver a privada

- **WHEN** una unidad común se marca como `private`
- **THEN** vuelve a comportarse como vivienda
- **THEN** los pases ya emitidos siguen siendo válidos

### Requirement: Effective access scope

The system SHALL compute the scope of a shared unit from its position in the tree and
from the allow/deny rules attached to it.

#### Scenario: Alcance por defecto

- **WHEN** una unidad común no tiene reglas
- **THEN** el alcance es la rama de su padre
- **THEN** cualquier miembro cuya unidad descienda de ese padre está en alcance

#### Scenario: Reglas allow

- **WHEN** la unidad común tiene al menos una regla `allow`
- **THEN** solo las ramas incluidas quedan en alcance
- **THEN** el alcance por defecto deja de aplicarse

#### Scenario: Reglas deny

- **WHEN** una regla `deny` cubre la unidad del miembro
- **THEN** el miembro queda fuera de alcance aunque una regla `allow` lo cubra

#### Scenario: Miembro sin unidad

- **WHEN** el miembro no tiene unidad asignada
- **THEN** queda fuera de alcance para toda unidad común

### Requirement: Scope management

The system SHALL let community and organization administrators manage the scope of a
shared unit.

#### Scenario: Reemplazar reglas

- **WHEN** un administrador envía el conjunto de reglas de alcance
- **THEN** las reglas anteriores se reemplazan por las nuevas
- **THEN** el cambio queda en la bitácora como `shared_scope.updated`

#### Scenario: Pases vigentes

- **WHEN** cambia el alcance de una unidad común
- **THEN** los pases ya emitidos no se modifican
- **THEN** el nuevo alcance aplica a los pases siguientes

#### Scenario: Sin permiso

- **WHEN** el actor no es administrador de la comunidad
- **THEN** la respuesta es `403`

### Requirement: Authorizing access to a shared unit

The system SHALL let any active member inside the effective scope issue a pass whose
destination is a shared unit.

#### Scenario: Miembro en alcance

- **WHEN** un residente dentro del alcance autoriza un pase a una zona común
- **THEN** el pase se crea con el ciclo de vida normal
- **THEN** el guardia lo valida sin cambios en el escaneo

#### Scenario: Fuera de alcance

- **WHEN** el residente está fuera del alcance
- **THEN** la respuesta es `403` con `code = shared_destination_out_of_scope`

#### Scenario: Administración

- **WHEN** un administrador de la comunidad autoriza fuera de su alcance
- **THEN** el pase se crea
- **THEN** el evento registra `override = true`

#### Scenario: Plataforma

- **WHEN** el actor es administrador de plataforma
- **THEN** la respuesta es `403`

#### Scenario: Unidad común archivada

- **WHEN** la unidad común está archivada
- **THEN** la respuesta es `409` con `code = shared_unit_not_active`

### Requirement: Administrative restrictions

The system SHALL let administrators block a membership or a branch from authorizing
access to shared units, with a reason, an optional expiry and revocation.

#### Scenario: Restricción por membresía

- **WHEN** el administrador restringe una membresía con motivo
- **THEN** esa membresía no puede autorizar pases a unidades comunes
- **THEN** sigue pudiendo autorizar pases a su propia vivienda

#### Scenario: Restricción por rama

- **WHEN** el administrador restringe un nodo
- **THEN** los miembros cuya unidad desciende de ese nodo quedan bloqueados

#### Scenario: Filtro por rol

- **WHEN** la restricción indica `roleFilter = 'owner'`
- **THEN** solo los propietarios de la rama quedan bloqueados
- **THEN** arrendatarios y residentes de la misma rama no se ven afectados

#### Scenario: Motivo obligatorio

- **WHEN** se crea una restricción sin motivo
- **THEN** la respuesta es `400`
- **THEN** no se crea la restricción

#### Scenario: Vigencia

- **WHEN** una restricción vence
- **THEN** deja de bloquear automáticamente
- **THEN** permanece en el historial como inactiva

#### Scenario: Revocación

- **WHEN** el administrador revoca una restricción
- **THEN** el bloqueo termina de inmediato
- **THEN** queda el evento `shared_access.restriction_revoked`

#### Scenario: Solo administración

- **WHEN** un residente intenta crear o revocar una restricción
- **THEN** la respuesta es `403`

### Requirement: Restriction feedback

The system SHALL explain to the resident why the authorization was refused.

#### Scenario: Bloqueo vigente

- **WHEN** un residente restringido intenta autorizar acceso a una zona común
- **THEN** la respuesta es `403` con `code = shared_access_restricted`
- **THEN** incluye el motivo y, si existe, la fecha de vencimiento

#### Scenario: Restricción vencida

- **WHEN** la restricción ya venció
- **THEN** la autorización se permite
- **THEN** no se muestra ningún bloqueo

### Requirement: Traceability

The system SHALL record every change to shared units, scope and restrictions.

#### Scenario: Eventos

- **WHEN** se marca una unidad como común, cambia el alcance o se crea o revoca una
  restricción
- **THEN** se emite el evento correspondiente en la bitácora
- **THEN** el evento incluye actor, unidad común y detalle del cambio

#### Scenario: Pase a zona común

- **WHEN** se emite un pase hacia una zona común
- **THEN** el evento del pase incluye `shared = true` y el motivo de la restricción
  cuando hubo override
