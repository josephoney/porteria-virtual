## MODIFIED Requirements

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
