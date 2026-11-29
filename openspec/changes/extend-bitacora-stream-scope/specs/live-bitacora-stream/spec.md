## ADDED Requirements

### Requirement: Consolidated stream for administrators

The bitácora stream SHALL serve the consolidated view of an organization and of the
platform, not only a single community.

#### Scenario: Admin de organización sin comunidad

- **WHEN** un `org_admin` abre el stream sin `communityId`
- **THEN** recibe los eventos de las comunidades de su organización
- **THEN** no recibe eventos de otras organizaciones

#### Scenario: Plataforma

- **WHEN** un administrador de plataforma abre el stream sin `communityId`
- **THEN** recibe los eventos de todas las comunidades

#### Scenario: Comunidad concreta

- **WHEN** se pide el stream de una comunidad
- **THEN** sólo se reenvían sus eventos
- **THEN** un `org_admin` no puede pedir una comunidad de otra organización

#### Scenario: Sin permiso consolidado

- **WHEN** un usuario que no es admin de organización ni de plataforma pide el
  stream sin `communityId`
- **THEN** la respuesta es `400`
