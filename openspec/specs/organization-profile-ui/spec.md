# organization-profile-ui Specification

## Purpose
TBD - created by archiving change polish-admin-workspace. Update Purpose after archive.
## Requirements
### Requirement: Logo upload is a button

In Mi Organización and in the community detail, the logo control MUST be an outline button that opens the file picker. A visible file input MUST NOT be rendered as the primary control.

#### Scenario: No logo yet

- **WHEN** the organization or community has no `logoAssetId`
- **THEN** the preview box shows “Sin logo” and the action reads “Elegir logo”

#### Scenario: Logo already uploaded

- **WHEN** a `logoAssetId` exists
- **THEN** the preview box shows the image with `object-contain`
- **THEN** the action reads “Cambiar logo”

#### Scenario: Invalid file

- **WHEN** the selected file is not PNG, JPG or WEBP, or exceeds 500 KB
- **THEN** the upload is not attempted
- **THEN** an inline error explains the accepted formats and the size limit

#### Scenario: Valid file

- **WHEN** a valid file is selected
- **THEN** the file name is shown next to the button
- **THEN** the asset is uploaded and the preview updates

### Requirement: Centered logo placeholder

The logo preview box MUST center its placeholder horizontally and vertically.

#### Scenario: Empty placeholder

- **WHEN** no logo is loaded
- **THEN** “Sin logo” is centered inside the box

#### Scenario: Same treatment on mobile

- **WHEN** the viewport is 390 pixels wide
- **THEN** the preview box keeps the placeholder centered and the button stays reachable

### Requirement: Compact organization profile form

The Mi Organización form MUST size each field for the data it captures instead of
stretching every input to the full row.

#### Scenario: Field limits

- **WHEN** the organization form renders
- **THEN** NIT accepts at most 9 digits
- **THEN** phone and legal representative phone accept at most 20 characters and show
  the country-code hint
- **THEN** address accepts at most 80 characters
- **THEN** municipality accepts at most 30 characters, department at most 15 and
  country at most 60
- **THEN** legal representative name accepts at most 40 characters and document at
  most 10

#### Scenario: Field widths

- **WHEN** the form renders on desktop
- **THEN** NIT, document and department use narrow fields
- **THEN** phone and legal representative fields use medium fields
- **THEN** address and welcome message use wide fields without reaching the full
  container width
- **THEN** address shares the first row with phone, to the right of it

#### Scenario: Compact summary

- **WHEN** Mi Organización renders
- **THEN** the content is left-aligned, not centered
- **THEN** a compact row at the top shows the organization name, address, municipality,
  department, country and phone
- **THEN** the slug is not shown in the summary and stays stable when the name changes
- **THEN** the editable fields appear below that summary

#### Scenario: Editable organization name

- **WHEN** an org admin changes the organization name
- **THEN** the form offers an editable name field
- **THEN** saving updates the workspace name
- **THEN** the slug remains unchanged

### Requirement: Legal representative is informational

The legal representative section MUST capture name, document and contact phone without
requiring a system user.

#### Scenario: No user selector

- **WHEN** the org admin edits the legal representative
- **THEN** the form offers free-text name, document and phone fields
- **THEN** it does not require selecting a person or membership

### Requirement: Retention and preservation section

Data retention MUST live in its own section, together with preservation holds.

#### Scenario: Separate section

- **WHEN** the org admin opens Mi Organización
- **THEN** retention days and preservation holds appear under “Retención y preservación
  de datos”
- **THEN** the retention control is separate from the company data form
- **THEN** the retention selector is only as wide as its text
- **THEN** changing retention has its own save action



### Requirement: Prominent workspace name

The organization name in Mi Organización and the community name in the community detail MUST render at `text-base font-bold`, while the field label stays muted and uppercase.

#### Scenario: Organization name

- **WHEN** an `org_admin` opens Mi Organización
- **THEN** the value of the “Organización” field renders at `text-base font-bold`
- **THEN** the “Organización” label renders at `text-xs uppercase text-muted-foreground`

#### Scenario: Community name

- **WHEN** an admin expands a community row
- **THEN** the community name renders at `text-base font-bold`

