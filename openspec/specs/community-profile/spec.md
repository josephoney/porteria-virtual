# community-profile Specification

## Purpose

Define the community (tenant) profile that every other capability hangs from:
identity and contact data, type and label, branding, street address, optional
latitude/longitude with their map and reverse-geocoding behaviour, and the
municipality/department/country fields that feed the map label and the weather
widget.
## Requirements
### Requirement: Community profile fields

The system SHALL store a community profile with contact, type, coordinates and branding.

#### Scenario: Profile fields

- **WHEN** a community profile is read
- **THEN** it includes name, slug, organization, address, phone, type, type label,
  latitude, longitude, logo and welcome message

#### Scenario: Address and coordinates

- **WHEN** a community is created or updated
- **THEN** the address is a human-readable street address
- **THEN** latitude and longitude are optional independent coordinates

#### Scenario: Coordinate validation

- **WHEN** latitude is outside `-90..90` or longitude is outside `-180..180`
- **THEN** the update is rejected with status 400

#### Scenario: Location picked on a map

- **WHEN** an admin opens the community create or edit dialog
- **THEN** the form offers a map with the current location marked, if any
- **WHEN** the admin searches a place, clicks the map or drags the marker
- **THEN** latitude and longitude are written from the chosen point with six
  decimals
- **THEN** the coordinates announced under the map match the saved values

#### Scenario: Address autofilled from the map

- **WHEN** the admin picks a point on the map (search, click or drag)
- **THEN** the system reverse geocodes the point with Nominatim
- **THEN** address, municipality, department and country of the form are filled
  from the result, keeping any field the map does not report
- **THEN** the address is composed from the street and house number reported at
  building zoom, and is left untouched when the point has no street
- **THEN** the country is matched against the country catalogue by ISO code and
  visible name, so the stored value stays a catalogue entry
- **THEN** a failed or slow lookup leaves the fields as they were and never
  blocks saving

#### Scenario: Place names cleaned

- **WHEN** the reverse geocoding result names a settlement with its category
  attached (for example `Bogotá ciudad`)
- **THEN** the stored municipality keeps only the name (`Bogotá`)
- **THEN** the label shown under the map and in the app weather card does not
  repeat the city when the department already starts with it
  (`Bogotá, Distrito Capital`)

#### Scenario: Map starts in the selected country

- **WHEN** the community has no coordinates and the form already has a country
- **THEN** the map starts centered on that country at country zoom
- **WHEN** the admin removes the location
- **THEN** the map returns to the country view

#### Scenario: Numeric fields remain the source of truth

- **WHEN** the admin types latitude or longitude directly
- **THEN** the map recenters on the typed point
- **THEN** saving without touching the map stores exactly the typed values

#### Scenario: Location removed

- **WHEN** the admin clears the location from the dialog
- **THEN** both coordinates are saved as null
- **THEN** the community no longer receives weather in the app

#### Scenario: Saved location preview

- **WHEN** an admin expands a community row that has coordinates
- **THEN** the location section shows a read-only map of the saved point
- **THEN** the preview does not accept clicks, drags or zoom, so expanding a row
  never moves the map by accident
- **THEN** the map takes the width of its column and no caption or coordinate
  line is printed over or under it
- **THEN** the coordinates remain available in the edit form and in the map's
  accessible name
- **THEN** a community without coordinates shows an empty state that opens the
  edit dialog instead of a map

#### Scenario: Preview keeps a readable basemap

- **WHEN** the dashboard is in dark mode
- **THEN** the preview keeps the light basemap style so streets stay readable at
  card size
- **THEN** the tile attribution stays visible in both themes and is never hidden
  or removed

#### Scenario: Map unavailable

- **WHEN** the map tiles or the place search cannot be loaded
- **THEN** the dialog still offers the numeric coordinates and can be saved
- **THEN** the preview falls back to the coordinates in text

### Requirement: Community type

Communities SHALL have a controlled type with a custom fallback.

#### Scenario: Catalog values
- **WHEN** a community type is saved
- **THEN** it is one of `conjunto`, `condominio`, `club`, `hotel`, `edificio` or `otro`

#### Scenario: Other requires label
- **WHEN** a community type is `otro` and `type_label` is empty
- **THEN** the update is rejected with status 400

#### Scenario: Custom label
- **WHEN** a community type is `otro` with a custom label
- **THEN** the label is displayed instead of the enum value

### Requirement: Community creation and editing

Community profile writes SHALL follow the administrative hierarchy.

#### Scenario: Org admin creates community
- **WHEN** an `org_admin` creates a community in their organization
- **THEN** the community is created with the organization
- **THEN** the org admin can edit it without a `community_admin` membership

#### Scenario: Org admin edits any community in scope
- **WHEN** an `org_admin` edits a community of their organization
- **THEN** the update is allowed and audited

#### Scenario: Community admin edits assigned community
- **WHEN** a `community_admin` edits a community where they have an active membership
- **THEN** the update is allowed and audited

#### Scenario: Community admin lists assigned communities
- **WHEN** a `community_admin` opens Comunidades
- **THEN** the list only includes communities where they have an active membership
- **THEN** they can edit those communities
- **THEN** creating a community or inviting another community admin is not offered

#### Scenario: Community admin creates community
- **WHEN** a `community_admin` tries to create a community
- **THEN** the response has status 403

#### Scenario: Cross-organization access
- **WHEN** an admin edits a community from another organization
- **THEN** the response has status 404

#### Scenario: Superadmin read-only
- **WHEN** a platform admin requests community profiles
- **THEN** the profiles are returned
- **WHEN** the platform admin tries to mutate a community
- **THEN** the response has status 403

### Requirement: Community administrator invitation

Community administrator assignment SHALL use the invitation flow.

#### Scenario: Invite community admin
- **WHEN** an org admin invites an email as `community_admin` for a selected community
- **THEN** an invitation is created with the organization and community
- **THEN** acceptance creates a `community_admin` membership for that community

#### Scenario: Multiple communities
- **WHEN** the same person is invited as `community_admin` for two communities
- **THEN** two active memberships are created
- **THEN** the person can switch between both community contexts

#### Scenario: Duplicate membership
- **WHEN** an invitation would create a duplicate active community membership
- **THEN** the response has status 409

#### Scenario: Scope violation
- **WHEN** an org admin invites a community admin outside their organization
- **THEN** the response has status 404

### Requirement: Community branding and welcome

Communities SHALL support a logo and welcome message.

#### Scenario: Community logo
- **WHEN** a community has a logo asset
- **THEN** the community view shows that logo

#### Scenario: Fallback logo
- **WHEN** a community has no logo
- **THEN** the default platform icon is shown

#### Scenario: Community welcome
- **WHEN** a community has a welcome message
- **THEN** its overview shows it to users in scope

#### Scenario: Empty welcome
- **WHEN** the welcome message is null
- **THEN** the overview shows the default empty state

### Requirement: Map engine ships with the deployed build

The community maps SHALL work on the deployed dashboard and not only on the
development server.

#### Scenario: Map loads from the production bundle

- **WHEN** an admin opens a community dialog on the deployed dashboard
- **THEN** the map renders its streets, zoom controls and marker
- **THEN** the engine worker is served by the same bundle, so the map never stays
  on `Cargando mapa…` nor reports that it could not load

#### Scenario: Missing worker is a build defect

- **WHEN** a build of the dashboard is produced
- **THEN** the emitted assets include the map engine worker
- **THEN** reviewing only the development server is not enough to consider the
  map verified

