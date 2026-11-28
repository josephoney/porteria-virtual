## ADDED Requirements

### Requirement: Shared access schema

The database SHALL store the usage kind of a unit, its scope rules and the
administrative restrictions.

#### Scenario: Columna de uso

- **WHEN** se aplica la migración
- **THEN** `location_units` tiene `usage_kind` con valores `private` y `shared`
- **THEN** el valor por defecto es `private` y las filas existentes quedan como privadas
- **THEN** existe `shared_capacity` entero opcional

#### Scenario: Reglas de alcance

- **WHEN** se guarda una regla de alcance
- **THEN** queda en `shared_unit_scopes` con la unidad común, el nodo y el efecto
- **THEN** no se puede repetir la misma pareja unidad común y nodo

#### Scenario: Restricciones

- **WHEN** se crea una restricción
- **THEN** queda en `shared_access_restrictions` con destino, motivo, estado y autor
- **THEN** el destino es una membresía o un nodo según `target_kind`
- **THEN** `role_filter` es opcional

#### Scenario: Integridad

- **WHEN** se borra una unidad común
- **THEN** sus reglas y restricciones se eliminan en cascada
- **THEN** los pases ya emitidos no se borran

#### Scenario: Índices

- **WHEN** se consultan restricciones activas de un miembro
- **THEN** la consulta usa los índices por destino y por estado
