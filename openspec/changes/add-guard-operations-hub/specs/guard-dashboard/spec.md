## ADDED Requirements

### Requirement: Community admin access to the guard panel

The `/guard` route SHALL allow the community admin to open the guard operations
view for their community.

#### Scenario: Acceso del admin de comunidad

- **WHEN** un `community_admin` navega a `/guard`
- **THEN** la ruta no lo rechaza
- **THEN** opera con su comunidad fija y el selector de acceso

#### Scenario: Alcance

- **WHEN** el admin de comunidad consulta roster, perfil o bitácora
- **THEN** solo ve datos de su comunidad
