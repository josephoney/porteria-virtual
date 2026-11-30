## Purpose

Shared TypeScript types, enums and DTOs used across apps and servers.
## Requirements
### Requirement: Shared TypeScript type definitions
The `@porteria/shared` package SHALL export TypeScript types, interfaces, enums, and DTOs used across all apps and servers.

#### Scenario: Importing a shared type
- **WHEN** a file in `apps/dashboard` imports `import { Organization } from '@porteria/shared'`
- **THEN** the `Organization` type is available with full TypeScript autocompletion
- **THEN** the type is identical across all consumers

#### Scenario: Type changes propagate
- **WHEN** a type in `packages/shared` is modified
- **THEN** TypeScript immediately reports errors in all consuming files
- **THEN** the developer can fix type errors before runtime

### Requirement: Domain entity types
The shared package SHALL define TypeScript types for core domain entities of the
tenancy hierarchy.

#### Scenario: Organization entity type
- **WHEN** a developer inspects the `Organization` type
- **THEN** it includes at minimum: `id`, `name`, `createdAt`, `updatedAt`
- **THEN** it uses `string` for IDs and `Date` for timestamps

#### Scenario: User entity type
- **WHEN** a developer inspects the `User` type
- **THEN** it includes at minimum: `id`, `email`, `name`, `isPlatformAdmin`,
  `active`, `createdAt`
- **THEN** it does NOT include a global `role`, `organizationId`, or `locationId`
- **THEN** tenant roles are represented by `Membership`

#### Scenario: Community entity type
- **WHEN** a developer inspects the `Community` type
- **THEN** it includes at minimum: `id`, `name`, `address`, `organizationId`,
  `timezone`, `status`
- **THEN** it references `Organization` through `organizationId`

### Requirement: API DTOs
The shared package SHALL define Data Transfer Objects for API request and response payloads.

#### Scenario: Login request DTO
- **WHEN** a developer inspects the `LoginRequest` type
- **THEN** it includes `email: string` and `password: string`

#### Scenario: Paginated response DTO
- **WHEN** a developer inspects the `PaginatedResponse<T>` generic type
- **THEN** it includes `data: T[]`, `total: number`, `page: number`, `pageSize: number`

### Requirement: Enum constants
The shared package SHALL define enum-like constants for domain values.

#### Scenario: Event types enum
- **WHEN** a developer uses `EventType.CallStarted`
- **THEN** the value is the string `'call.started'`
- **THEN** TypeScript enforces that only valid event types are used

#### Scenario: Membership roles enum
- **WHEN** a developer uses `MembershipRole.OrgAdmin`
- **THEN** the value is the string `'org_admin'`
- **THEN** the enum contains all roles: `OrgAdmin`, `CommunityAdmin`, `Operator`,
  `Guard`, `Owner`, `Tenant`, `Resident`, `Staff`

#### Scenario: Legacy user role removed
- **WHEN** a developer inspects `@porteria/shared`
- **THEN** `UserRole` no longer exposes `admin`, `operator`, `guard`, or `resident` as
  global user roles
- **THEN** those concepts exist only as `MembershipRole` values

### Requirement: Package exports
The shared package SHALL export all types and constants through a single entry point.

#### Scenario: Package main entry point
- **WHEN** another package depends on `@porteria/shared`
- **THEN** importing from `@porteria/shared` resolves to the package's main entry point
- **THEN** all public types, DTOs, and enums are importable from this single entry

#### Scenario: Type-only imports
- **WHEN** a consumer uses `import type { User } from '@porteria/shared'`
- **THEN** the import is erased at compile time with no runtime overhead

### Requirement: Tenancy and membership types

The shared package SHALL define types for the tenancy hierarchy and memberships.

#### Scenario: Community type

- **WHEN** a developer inspects the `Community` type
- **THEN** it includes `id`, `name`, `address`, `timezone`, `organizationId`,
  `status`, `createdAt`, `updatedAt`

#### Scenario: Building and Unit types

- **WHEN** a developer inspects `Building` and `Unit`
- **THEN** `Building` includes `id`, `communityId`, `name`, `code`, `floors`
- **THEN** `Unit` includes `id`, `communityId`, `buildingId`, `code`, `floor`, `type`,
  `status`

#### Scenario: Membership type

- **WHEN** a developer inspects the `Membership` type
- **THEN** it includes `id`, `userId`, `organizationId`, `communityId`, `unitId`,
  `role`, `status`, `validFrom`, `validTo`

#### Scenario: Active context type

- **WHEN** a developer inspects the `AuthContext` type
- **THEN** it includes `userId`, `email`, `orgId`, `membershipId`, `role`,
  `communityId`, `unitId`, `isPlatformAdmin`

### Requirement: Auth DTOs for membership context

The shared package SHALL define DTOs for login context selection and switching.

#### Scenario: Login response with memberships

- **WHEN** a developer inspects the login response type
- **THEN** it can represent either `{ accessToken, refreshToken, user,
  activeMembership }` or `{ requiresContextSelection: true, memberships: [...] }`

#### Scenario: Context switch DTO

- **WHEN** a developer inspects the context switch request DTO
- **THEN** it includes `membershipId: string`

### Requirement: Tenant slug and public community types

The shared package SHALL define types for slugs and public community resolution.

#### Scenario: Public community type
- **WHEN** a developer inspects `PublicCommunity`
- **THEN** it includes `id`, `name`, `slug`, `address`, `timezone`, and
  `organization: { id, name, slug }`
- **THEN** it does not include members, units, or users

#### Scenario: Slug template type
- **WHEN** a developer inspects `SlugTemplate`
- **THEN** it includes `minLength`, `maxLength`, `pattern`, and `reservedWords`

### Requirement: Invitation types and DTOs

The shared package SHALL define invitation contracts.

#### Scenario: Invitation status enum
- **WHEN** a developer uses `InvitationStatus.Pending`
- **THEN** the value is the string `'pending'`
- **THEN** the enum includes `Pending`, `Accepted`, `Revoked`, and `Expired`

#### Scenario: Invitation entity type
- **WHEN** a developer inspects `Invitation`
- **THEN** it includes `id`, `email`, `organizationId`, `communityId`, `unitId`,
  `role`, `status`, `expiresAt`, `acceptedAt`, `invitedBy`, `createdAt`

#### Scenario: Create invitation DTO
- **WHEN** a developer inspects `CreateInvitationDto`
- **THEN** it includes `email`, `role`, `organizationId?`, `communityId?`, `unitId?`,
  and `expiresInDays?`

#### Scenario: Accept invitation DTO
- **WHEN** a developer inspects `AcceptInvitationDto`
- **THEN** it includes `name?` and `password?`

#### Scenario: Invitation created response
- **WHEN** a developer inspects `InvitationCreatedResponse`
- **THEN** it includes `invitation` and `acceptUrl`
- **THEN** the raw token is not represented outside `acceptUrl`

#### Scenario: Public invitation preview
- **WHEN** a developer inspects `PublicInvitationPreview`
- **THEN** it includes `communityName`, `unitCode`, `role`, and `maskedEmail`

### Requirement: Platform management DTOs

The shared package SHALL define platform CRUD contracts.

#### Scenario: Create organization DTO
- **WHEN** a developer inspects `CreateOrganizationDto`
- **THEN** it includes `name` and optional `slug`

#### Scenario: Create community DTO
- **WHEN** a developer inspects `CreateCommunityDto`
- **THEN** it includes `organizationId`, `name`, `address`, `timezone`, and optional
  `slug`

#### Scenario: Create building DTO
- **WHEN** a developer inspects `CreatePlatformBuildingDto`
- **THEN** it includes `communityId`, `name`, optional `code`, and optional `floors`

#### Scenario: Create unit DTO
- **WHEN** a developer inspects `CreatePlatformUnitDto`
- **THEN** it includes `communityId`, optional `buildingId`, `code`, optional `floor`,
  and `type`

### Requirement: Event envelope type

The shared package SHALL define the versioned event envelope used by producers and
consumers.

#### Scenario: Envelope fields
- **WHEN** a developer inspects `EventEnvelope`
- **THEN** it includes `eventId`, `eventType`, `version`, `occurredAt`,
  `organizationId`, `communityId?`, `actor?`, `accessPointId?`, `payload`

#### Scenario: Producer helper
- **WHEN** a producer creates an envelope
- **THEN** `eventId` is a new UUID and `occurredAt` is an ISO timestamp

### Requirement: Outbox status type

The shared package SHALL define the outbox lifecycle statuses.

#### Scenario: Outbox status enum
- **WHEN** a developer uses `OutboxStatus.Pending`
- **THEN** the value is the string `'pending'`
- **THEN** the enum includes `Pending`, `Processing`, `Done`, and `Dead`

#### Scenario: Outbox stats type
- **WHEN** a developer inspects `OutboxStats`
- **THEN** it includes `pending`, `processing`, `dead`, `oldestPendingAge`, and
  `lastError`

### Requirement: Access point types

The shared package SHALL export types for named access points.

#### Scenario: AccessPoint type

- **WHEN** a developer inspects `AccessPoint`
- **THEN** it includes `id`, `communityId`, `name`, `type`, `direction`, `active`,
  `gpioPin`, `createdAt` and `updatedAt`

#### Scenario: Access point direction values

- **WHEN** a developer inspects the direction enum
- **THEN** it contains `entry`, `exit` and `both`

### Requirement: Guard shift types

The shared package SHALL export types and enums for guard shifts.

#### Scenario: GuardShift type

- **WHEN** a developer inspects `GuardShift`
- **THEN** it includes `id`, `communityId`, `guardPersonId`, `guardAccountId`, `status`,
  `startedAt`, `endedAt`, `endedByPersonId`, `closedReason`, `createdAt` and `updatedAt`

#### Scenario: GuardShiftSegment type

- **WHEN** a developer inspects `GuardShiftSegment`
- **THEN** it includes `id`, `shiftId`, `accessPointId`, `startedAt`, `endedAt`,
  `endReason` and `createdAt`

#### Scenario: Shift status values

- **WHEN** a developer inspects the shift status enum
- **THEN** it contains `open` and `closed`

### Requirement: Bitácora types

The shared package SHALL export types and enums for the access bitácora.

#### Scenario: BitacoraEntry type

- **WHEN** a developer inspects `BitacoraEntry`
- **THEN** it includes `id`, `communityId`, `accessPointId`, `accessPointName`,
  `destinationLocationUnitId`, `destinationPath`, `authorizedByPersonId`,
  `authorizedByName`, `shiftId`, `type`, `source`, `authorPersonId`,
  `authorAccountId`, `passId`, `passScanId`, `summary`, `details` and `createdAt`

#### Scenario: BitacoraComment type

- **WHEN** a developer inspects `BitacoraComment`
- **THEN** it includes `id`, `entryId`, `authorPersonId`, `authorAccountId`, `body` and
  `createdAt`

#### Scenario: Entry type values

- **WHEN** a developer inspects the bitácora entry type enum
- **THEN** it contains `pass_entry`, `pass_exit`, `pass_rejected`, `scan_denied`,
  `shift_start`, `shift_end` and `manual`

#### Scenario: Source values

- **WHEN** a developer inspects the bitácora source enum
- **THEN** it contains `app`, `dashboard` and `system`

### Requirement: Guard and bitácora DTOs

The shared package SHALL export request and response DTOs for the new flows.

#### Scenario: Shift DTOs

- **WHEN** a developer inspects the shift DTOs
- **THEN** `StartShiftDto`, `ChangeAccessPointDto`, `GuardShiftCurrentResponse` and the
  shift history item are available

#### Scenario: Bitácora DTOs

- **WHEN** a developer inspects the bitácora DTOs
- **THEN** `BitacoraEntryDto`, `BitacoraEntryDetailDto`, `CreateBitacoraEntryDto`,
  `CreateBitacoraCommentDto` and the paginated list response are available

#### Scenario: Scan response additions

- **WHEN** a developer inspects `ScanPassResponse` and `ScanDecisionResponse`
- **THEN** they include `accessPointId`, `accessPointName`, `shiftId` and
  `bitacoraEntryId` as applicable

### Requirement: Workstation assignment types

The shared package SHALL export the types and DTOs used by the workstation resource, so the
API and the dashboard describe the same shape.

#### Scenario: Assignment DTO
- **WHEN** a developer imports the workstation assignment DTO
- **THEN** it contains `accessPointId` (nullable), `name`, `type`, `direction`, `active` and
  `communityId`

#### Scenario: Assignment result
- **WHEN** an assignment is saved while the guard has an open shift
- **THEN** the result type includes `appliesNextShift` and `activeShiftAccessPointId`
- **THEN** both fields are optional for the case without an open shift

#### Scenario: Assigned guard list item
- **WHEN** the dashboard renders the guards of an access point
- **THEN** the type includes `membershipId`, `personName`, `onShift` and `shiftId`
- **THEN** `shiftId` is null when the guard has no open shift

### Requirement: Pass enums

The shared package SHALL define pass-related enums.

#### Scenario: Pass type enum

- **WHEN** a developer uses `PassType.EntryOnly`
- **THEN** the value is the string `'entry_only'`
- **THEN** the enum includes `EntryOnly`, `EntryExit`, and `EntryExitRecurring`
- **THEN** `EntryExitRecurring` is reserved for Phase 2

#### Scenario: Pass status enum

- **WHEN** a developer uses `PassStatus.Active`
- **THEN** the value is the string `'active'`
- **THEN** the enum includes `Active`, `Used`, `Revoked`, and `Expired`

#### Scenario: Presence state enum

- **WHEN** a developer uses `PresenceState.Inside`
- **THEN** the value is the string `'inside'`
- **THEN** the enum includes `Outside` and `Inside`

#### Scenario: Scan enums

- **WHEN** a developer inspects `ScanAction`, `ScanStatus`, and `ScanResult`
- **THEN** `ScanAction` includes `Entry` and `Exit`
- **THEN** `ScanStatus` includes `Pending`, `Confirmed`, `Rejected`, and `Expired`
- **THEN** `ScanResult` includes `Authorized` and `Denied`

#### Scenario: Alert enums

- **WHEN** a developer inspects `PassAlertType` and `PassAlertStatus`
- **THEN** `PassAlertType` includes `MissingExit`
- **THEN** `PassAlertStatus` includes `Open` and `Resolved`

### Requirement: Pass entity types

The shared package SHALL define pass, scan, and alert types.

#### Scenario: AccessPass type

- **WHEN** a developer inspects `AccessPass`
- **THEN** it includes `id`, `communityId`, `locationUnitId`, `structureId`,
  `createdByPersonId`, `authorizedByPersonId`, `authorizedByDelegationId`,
  `visitorFirstName`, `visitorLastName`, `visitorDocument`, `hasVehicle`,
  `vehiclePlate`, `type`, `validFrom`, `validUntil`, `allowedDays`, `timeFrom`,
  `timeTo`, `status`, `presenceState`, `linkExpiresAt`, `pinEnabled`, `boundAt`,
  `entryAt`, `exitAt`, `entryCount`, `exitCount`, `createdAt`, `updatedAt`
- **THEN** it does not expose `linkTokenHash`, `deviceKeyHash`, or `pinHash`

#### Scenario: PassScan type

- **WHEN** a developer inspects `PassScan`
- **THEN** it includes `id`, `passId`, `guardPersonId`, `guardAccountId`, `communityId`,
  `locationUnitId`, `structureId`, `visitorFirstName`, `visitorLastName`,
  `visitorDocument`, `vehiclePlate`, `action`, `result`, `reason`, `status`,
  `scannedAt`, `confirmedAt`

#### Scenario: PassAlert type

- **WHEN** a developer inspects `PassAlert`
- **THEN** it includes `id`, `passId`, `communityId`, `type`, `status`, `dueAt`,
  `createdAt`, `resolvedAt`, `resolvedByPersonId`

### Requirement: Pass DTOs

The shared package SHALL define the API contracts for passes and scans.

#### Scenario: Create pass DTO

- **WHEN** a developer inspects `CreatePassDto`
- **THEN** it includes `locationUnitId`, `visitorFirstName`, `visitorLastName`,
  `visitorDocument`, `hasVehicle`, `vehiclePlate?`, `type`, `validFrom`, `validUntil`,
  `allowedDays?`, `timeFrom?`, `timeTo?`, `pin?`
- **THEN** it does not include `unitId` or `communityId`
- **THEN** the server derives `communityId` and `structureId` from `locationUnitId`

#### Scenario: Pass link response

- **WHEN** a developer inspects `PassLinkResponse`
- **THEN** it includes `pass`, `shareUrl`, and `qrToken`
- **THEN** it does not expose the raw link token separately

#### Scenario: Public pass preview

- **WHEN** a developer inspects `PublicPassPreview`
- **THEN** it includes `communityName`, `visitorFirstName`, `maskedDocument`,
  `locationPath`, `validFrom`, `validUntil`, `timeFrom`, `timeTo`, `vehiclePlate`,
  `status`, `presenceState`, `pinRequired`
- **THEN** `locationPath` includes the structure, level, and unit labels

#### Scenario: Pass status response

- **WHEN** a developer inspects `PassStatusResponse`
- **THEN** it includes `status`, `presenceState`, and an optional `nextWindow`

#### Scenario: Scan response

- **WHEN** a developer inspects `ScanPassResponse`
- **THEN** it includes `scanId`, `authorized`, `action`, `reason`, `visitor`,
  `vehiclePlate`, `locationPath`, `authorizedByName`, `authorizedByPersonId`,
  `schedule`, `presenceState`

### Requirement: Node type catalogs

The shared package SHALL export the type catalogs for level 1 and for levels 2 and 3,
sorted alphabetically.

#### Scenario: Level 1 catalog

- **WHEN** a developer imports the level 1 catalog
- **THEN** it contains at least: Ala, Bloque, Edificio, Etapa, Interior, Manzana, Módulo,
  Núcleo, Pabellón, Piso, Sector, Torre, Unidad, Villa, Zona, Zona común
- **THEN** the entries are in alphabetical order
- **THEN** each entry has a stable identifier and a display label

#### Scenario: Levels 2 and 3 catalog

- **WHEN** a developer imports the levels 2 and 3 catalog
- **THEN** it contains at least: Apartamento, Bodega, Casa, Consultorio, Cuarto útil,
  Depósito, Habitación, Local, Lote, Oficina, Parqueadero, Suite, Terraza, Unidad
- **THEN** the entries are in alphabetical order

#### Scenario: Custom type

- **WHEN** the chosen type is `other`
- **THEN** the catalog exposes the "Otro" option with a free label

### Requirement: Generation DTOs

The shared package SHALL describe the generation request and its plan.

#### Scenario: Request

- **WHEN** a developer inspects the generation DTO
- **THEN** it includes `communityId`, `parentId`, `nodeType`, `branchLevelCount`, `mode`,
  the mode parameters and `dryRun`

#### Scenario: Plan

- **WHEN** the server returns a plan
- **THEN** it includes the nodes to create with level, name, parent reference and type
- **THEN** it includes the conflicts found, if any
- **THEN** it includes the total count

### Requirement: Pure generation planner

The shared package SHALL export a pure planner so the client and the server produce the
same names.

#### Scenario: Sequential mode

- **WHEN** the plan is requested with `count = 50`, prefix "Casa" and start 1
- **THEN** the names are `Casa 1` … `Casa 50`

#### Scenario: Floors mode

- **WHEN** the plan is requested with 5 floors and 6 units per floor
- **THEN** the level-2 names are `Piso 1` … `Piso 5`
- **THEN** the level-3 names are `101` … `106`, `201` … `206`, … `501` … `506`

#### Scenario: Padding

- **WHEN** the plan uses a padding of three digits
- **THEN** the numbers are formatted with leading zeros

#### Scenario: No I/O

- **WHEN** the planner is called
- **THEN** it performs no database or network access
- **THEN** the same input always produces the same output

### Requirement: Guard operations DTOs

The shared types SHALL describe the guard roster, guard profile and shift history.

#### Scenario: Roster

- **WHEN** se expone el roster
- **THEN** cada fila incluye `personId`, `personName`, `assigned`, `onShift`,
  `atThisAccess`, `startedAt`, `endedAt`, `shiftId` y `otherAccessName`

#### Scenario: Perfil

- **WHEN** se expone el perfil
- **THEN** incluye `documentNumber`, `phone`, `bloodType`, `supervisorName`,
  `supervisorPhone`, `emergencyContactName` y `emergencyContactPhone`

#### Scenario: Histórico

- **WHEN** se expone un turno histórico
- **THEN** incluye `startedAt`, `endedAt`, `durationSeconds`, `status`, `reason`,
  `accessPointName` y `closedByName`

#### Scenario: Exportación

- **WHEN** se solicita la exportación
- **THEN** el formato es `csv` o `pdf`
- **THEN** se respetan los filtros del histórico

