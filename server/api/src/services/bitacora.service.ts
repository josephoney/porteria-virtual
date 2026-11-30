import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  notInArray,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { publishBitacoraEvent } from '../lib/bitacora-bus.js';
import { createDb } from '@porteria/database';
import {
  accessPasses,
  accessPoints,
  accounts,
  bitacoraComments,
  bitacoraEntries,
  communities,
  guardShiftSegments,
  guardShifts,
  memberships,
  passAlerts,
  people,
  scanPhotos,
} from '@porteria/database/schema';
import { buildLocationPath } from './location-path.service.js';
import { countDailyUses, describeWindow } from './pass-schedule.service.js';
import type {
  BitacoraCommentDto,
  BitacoraEntryDetailDto,
  BitacoraEntryDto,
  BitacoraEntryType,
  BitacoraListResponse,
  BitacoraResult as BitacoraEntryResult,
  BitacoraSource,
  CreateBitacoraCommentDto,
  CreateBitacoraEntryDto,
} from '@porteria/shared';
import type { DbExecutor } from './outbox.service.js';

const db = createDb();

/**
 * Motivos que describen un código que no funciona. El resto de los rechazos
 * son decisiones (el guardia deniega, el residente revoca) o códigos de otra
 * comunidad. Los reportes de accesos reutilizan esta lista para no inventar
 * un segundo criterio.
 */
export const CODE_FAILURE_REASONS = [
  'invalid_or_expired_token',
  'pass_used',
  'expired',
  'not_valid_now',
  'out_of_days',
  'out_of_schedule',
  'daily_uses_exhausted',
  'wrong_direction',
  'token_already_used',
];

/** `details.reason` es texto libre dentro del JSONB; se lee como texto. */
const detailReason = sql<string | null>`${bitacoraEntries.details} ->> 'reason'`;

/** Deriva el resultado legible de una entrada a partir de su tipo y motivo. */
export function resolveEntryResult(type: string, details: unknown): BitacoraEntryResult {
  if (type === 'manual') return 'observation';
  if (type === 'pass_entry' || type === 'pass_exit') return 'authorized';
  if (type === 'pass_rejected') return 'denied';
  if (type === 'scan_denied') {
    const reason =
      typeof details === 'object' && details !== null
        ? (details as Record<string, unknown>).reason
        : null;
    return typeof reason === 'string' && CODE_FAILURE_REASONS.includes(reason)
      ? 'code_failure'
      : 'denied';
  }
  return 'observation';
}

export function resultCondition(result: BitacoraEntryResult) {
  switch (result) {
    case 'authorized':
      return inArray(bitacoraEntries.type, ['pass_entry', 'pass_exit']);
    case 'code_failure':
      return and(
        eq(bitacoraEntries.type, 'scan_denied'),
        inArray(detailReason, CODE_FAILURE_REASONS),
      );
    case 'denied':
      return or(
        eq(bitacoraEntries.type, 'pass_rejected'),
        and(
          eq(bitacoraEntries.type, 'scan_denied'),
          or(isNull(detailReason), notInArray(detailReason, CODE_FAILURE_REASONS)),
        ),
      );
    case 'observation':
      return eq(bitacoraEntries.type, 'manual');
  }
}

export interface BitacoraRequester {
  sub: string;
  personId?: string;
  accountId?: string;
  role: string;
  orgId: string;
  communityId: string | null;
  membershipId?: string;
  isPlatformAdmin: boolean;
}

export type BitacoraResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: 'not_found' | 'forbidden' | 'invalid' };

export interface InsertBitacoraEntryInput {
  communityId: string;
  accessPointId: string;
  accessPointName: string;
  destinationLocationUnitId?: string | null;
  destinationPath?: string | null;
  authorizedByPersonId?: string | null;
  authorizedByName?: string | null;
  authorizedByUnitPath?: string | null;
  authorizedByDocument?: string | null;
  authorizedByPhone?: string | null;
  shiftId?: string | null;
  type: BitacoraEntryType;
  source: BitacoraSource;
  authorPersonId?: string | null;
  authorAccountId?: string | null;
  passId?: string | null;
  passScanId?: string | null;
  summary: string;
  details?: Record<string, unknown>;
}

export interface BitacoraQuery {
  communityId?: string;
  accessPointId?: string;
  shiftId?: string;
  /** Persona que operó la portería; filtra por actor del evento. */
  guardId?: string;
  type?: BitacoraEntryType;
  result?: BitacoraEntryResult;
  /** Comma separated list of entry types, used to request the access group at once. */
  types?: string;
  /** Comma separated list of entry types to leave out, used to hide the shift events. */
  excludeTypes?: string;
  from?: string;
  to?: string;
  sort?: 'date' | 'person' | 'guard' | 'authorizer' | 'destination' | 'accessPoint' | 'community';
  dir?: 'asc' | 'desc';
  group?: 'none' | 'pass';
  page: number;
  pageSize: number;
}

type EntryRow = typeof bitacoraEntries.$inferSelect;

async function resolvePersonId(requester: BitacoraRequester): Promise<string | null> {
  if (requester.personId) return requester.personId;
  if (!requester.membershipId || requester.membershipId === 'platform') return null;
  const [row] = await db
    .select({ personId: memberships.personId })
    .from(memberships)
    .where(eq(memberships.id, requester.membershipId))
    .limit(1);
  return row?.personId ?? null;
}

interface AuthorizerContext {
  unitPath: string | null;
  document: string | null;
  phone: string | null;
  email: string | null;
}

/**
 * Unidad de residencia, documento y teléfono de quien autoriza. Es el dato que
 * desambigua dos personas homónimas de unidades distintas.
 */
async function resolveAuthorizerContext(
  personId: string,
  communityId: string,
): Promise<AuthorizerContext> {
  const [person] = await db
    .select({
      documentNumber: people.documentNumber,
      phone: people.phone,
      contactEmail: people.contactEmail,
    })
    .from(people)
    .where(eq(people.id, personId))
    .limit(1);

  const [membership] = await db
    .select({ locationUnitId: memberships.locationUnitId })
    .from(memberships)
    .where(
      and(
        eq(memberships.personId, personId),
        eq(memberships.communityId, communityId),
        eq(memberships.status, 'active'),
        isNotNull(memberships.locationUnitId),
      ),
    )
    .orderBy(desc(memberships.createdAt))
    .limit(1);

  const unitPath = membership?.locationUnitId
    ? ((await buildLocationPath(membership.locationUnitId)) ?? null)
    : null;

  // El correo puede vivir en la persona o en su cuenta; se usa el primero que
  // exista para que el detalle siempre muestre un contacto.
  let email = person?.contactEmail ?? null;
  if (!email) {
    const [account] = await db
      .select({ email: accounts.email })
      .from(accounts)
      .where(eq(accounts.personId, personId))
      .limit(1);
    email = account?.email ?? null;
  }

  return {
    unitPath,
    document: person?.documentNumber ?? null,
    phone: person?.phone ?? null,
    email,
  };
}

export async function insertBitacoraEntry(
  executor: DbExecutor,
  input: InsertBitacoraEntryInput,
): Promise<EntryRow> {
  // Snapshot del autorizador: se resuelve una vez, al crear el registro, para
  // que mover a la persona de unidad no reescriba el pasado.
  const authorizerContext =
    input.authorizedByPersonId && !input.authorizedByUnitPath
      ? await resolveAuthorizerContext(input.authorizedByPersonId, input.communityId)
      : null;

  const [row] = await executor
    .insert(bitacoraEntries)
    .values({
      communityId: input.communityId,
      accessPointId: input.accessPointId,
      accessPointName: input.accessPointName,
      destinationLocationUnitId: input.destinationLocationUnitId ?? null,
      destinationPath: input.destinationPath ?? null,
      authorizedByPersonId: input.authorizedByPersonId ?? null,
      authorizedByName: input.authorizedByName ?? null,
      authorizedByUnitPath: input.authorizedByUnitPath ?? authorizerContext?.unitPath ?? null,
      authorizedByDocument: input.authorizedByDocument ?? authorizerContext?.document ?? null,
      authorizedByPhone: input.authorizedByPhone ?? authorizerContext?.phone ?? null,
      shiftId: input.shiftId ?? null,
      type: input.type,
      source: input.source,
      authorPersonId: input.authorPersonId ?? null,
      authorAccountId: input.authorAccountId ?? null,
      passId: input.passId ?? null,
      passScanId: input.passScanId ?? null,
      summary: input.summary,
      details: input.details ?? {},
    })
    .returning();
  // Every write goes through here, so this is the one place that needs to notify
  // the open boards.
  publishBitacoraEvent({
    communityId: row.communityId,
    entryId: row.id,
    type: row.type,
    createdAt: row.createdAt.toISOString(),
  });
  return row;
}

function maskDocument(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 4) return '***';
  return `***${trimmed.slice(-4)}`;
}

/**
 * Whether this requester may read the visitor's document unmasked.
 *
 * The full document is what lets an administrator answer "who entered" after an
 * incident. A guard or an operator gets the record they need to work — name,
 * time, result, reason — without a document they would otherwise collect.
 */
function canReadVisitorDocument(requester: BitacoraRequester): boolean {
  if (requester.isPlatformAdmin) return true;
  return requester.role === 'org_admin' || requester.role === 'community_admin';
}

function maskDetails(details: unknown): Record<string, unknown> {
  const clone =
    typeof details === 'object' && details !== null
      ? (JSON.parse(JSON.stringify(details)) as Record<string, unknown>)
      : {};
  const visitor = clone.visitor;
  if (visitor && typeof visitor === 'object') {
    const visitorRecord = visitor as Record<string, unknown>;
    if (typeof visitorRecord.document === 'string') {
      visitorRecord.document = maskDocument(visitorRecord.document);
    }
  }
  if (typeof clone.visitorDocument === 'string') {
    clone.visitorDocument = maskDocument(clone.visitorDocument);
  }
  return clone;
}

function authorName(
  firstName: string | null,
  lastName: string | null,
  email: string | null,
): string | null {
  if (firstName || lastName) return [firstName, lastName].filter(Boolean).join(' ');
  return email;
}

function toEntryDto(
  row: EntryRow,
  author: { firstName: string | null; lastName: string | null; email: string | null },
  commentCount: number,
  full: boolean,
  missingExitAlert = false,
  communityName: string | null = null,
  authorizerContext: AuthorizerContext | null = null,
  photoCount = 0,
): BitacoraEntryDto {
  const authorNameValue = authorName(author.firstName, author.lastName, author.email);
  const note = (row.details as Record<string, unknown> | null)?.note;
  // Una novedad es el texto que el guardia escribe al crear el registro; un
  // comentario es una adición posterior y no cuenta aquí.
  const newsCount =
    row.type === 'manual' || (typeof note === 'string' && note.trim().length > 0) ? 1 : 0;

  return {
    id: row.id,
    communityId: row.communityId,
    communityName,
    accessPointId: row.accessPointId,
    accessPointName: row.accessPointName,
    destinationLocationUnitId: row.destinationLocationUnitId,
    destinationPath: row.destinationPath,
    authorizedByPersonId: row.authorizedByPersonId,
    authorizedByName: row.authorizedByName,
    authorizedByUnitPath: row.authorizedByUnitPath ?? authorizerContext?.unitPath ?? null,
    authorizedByDocument: row.authorizedByDocument ?? authorizerContext?.document ?? null,
    authorizedByPhone: row.authorizedByPhone ?? authorizerContext?.phone ?? null,
    authorizedByEmail: authorizerContext?.email ?? null,
    shiftId: row.shiftId,
    type: row.type,
    result: resolveEntryResult(row.type, row.details),
    source: row.source,
    guardPersonId: row.authorPersonId,
    guardName: authorNameValue,
    authorName: authorNameValue,
    passId: row.passId,
    passScanId: row.passScanId,
    summary: row.summary,
    details: full ? ((row.details as Record<string, unknown>) ?? {}) : maskDetails(row.details),
    commentCount,
    newsCount,
    photoCount,
    missingExitAlert,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Expresión SQL del orden elegido; los textos se comparan sin mayúsculas. */
function bitacoraSortExpression(sort: NonNullable<BitacoraQuery['sort']>): SQL {
  switch (sort) {
    case 'person':
      return sql`nullif(trim(lower(coalesce(${bitacoraEntries.details}->'visitor'->>'firstName', '') || ' ' || coalesce(${bitacoraEntries.details}->'visitor'->>'lastName', ''))), '')`;
    case 'guard':
      return sql`nullif(trim(lower(coalesce(${people.firstName}, '') || ' ' || coalesce(${people.lastName}, '') || ' ' || coalesce(${accounts.email}, ''))), '')`;
    case 'authorizer':
      return sql`nullif(lower(coalesce(${bitacoraEntries.authorizedByName}, '')), '')`;
    case 'destination':
      return sql`nullif(lower(coalesce(${bitacoraEntries.destinationPath}, '')), '')`;
    case 'accessPoint':
      return sql`nullif(lower(${bitacoraEntries.accessPointName}), '')`;
    case 'community':
      return sql`nullif(lower(coalesce(${communities.name}, '')), '')`;
    case 'date':
    default:
      return sql`${bitacoraEntries.createdAt}`;
  }
}

async function canReadEntry(requester: BitacoraRequester, entry: EntryRow): Promise<boolean> {
  if (requester.isPlatformAdmin) return true;

  if (requester.role === 'org_admin') {
    const [community] = await db
      .select({ organizationId: communities.organizationId })
      .from(communities)
      .where(eq(communities.id, entry.communityId))
      .limit(1);
    return Boolean(community && community.organizationId === requester.orgId);
  }

  if (requester.role === 'community_admin') {
    return entry.communityId === requester.communityId;
  }

  if (requester.role === 'operator') {
    return Boolean(requester.communityId) && entry.communityId === requester.communityId;
  }

  if (requester.role === 'guard') {
    const personId = await resolvePersonId(requester);
    if (!personId) return false;
    const [segment] = await db
      .select({ id: guardShiftSegments.id })
      .from(guardShiftSegments)
      .innerJoin(guardShifts, eq(guardShiftSegments.shiftId, guardShifts.id))
      .where(
        and(
          eq(guardShifts.guardPersonId, personId),
          eq(guardShiftSegments.accessPointId, entry.accessPointId),
        ),
      )
      .limit(1);
    return Boolean(segment);
  }

  return false;
}

async function guardHasOpenSegment(
  requester: BitacoraRequester,
  accessPointId: string,
): Promise<boolean> {
  const personId = await resolvePersonId(requester);
  if (!personId) return false;
  const [row] = await db
    .select({ id: guardShiftSegments.id })
    .from(guardShiftSegments)
    .innerJoin(guardShifts, eq(guardShiftSegments.shiftId, guardShifts.id))
    .where(
      and(
        eq(guardShifts.guardPersonId, personId),
        eq(guardShifts.status, 'open'),
        isNull(guardShiftSegments.endedAt),
        eq(guardShiftSegments.accessPointId, accessPointId),
      ),
    )
    .limit(1);
  return Boolean(row);
}

async function loadAccessPoint(accessPointId: string) {
  const [row] = await db
    .select({
      id: accessPoints.id,
      name: accessPoints.name,
      communityId: accessPoints.communityId,
      active: accessPoints.active,
    })
    .from(accessPoints)
    .where(eq(accessPoints.id, accessPointId))
    .limit(1);
  return row ?? null;
}

async function loadAuthor(entry: EntryRow) {
  if (!entry.authorPersonId) {
    return { firstName: null, lastName: null, email: null };
  }
  const [row] = await db
    .select({
      firstName: people.firstName,
      lastName: people.lastName,
      email: accounts.email,
    })
    .from(people)
    .leftJoin(accounts, eq(accounts.personId, people.id))
    .where(eq(people.id, entry.authorPersonId))
    .limit(1);
  return {
    firstName: row?.firstName ?? null,
    lastName: row?.lastName ?? null,
    email: row?.email ?? null,
  };
}

export async function listBitacora(
  requester: BitacoraRequester,
  query: BitacoraQuery,
): Promise<BitacoraResult<BitacoraListResponse>> {
  if (requester.role === 'resident') {
    return { ok: false, code: 'forbidden' };
  }

  const conditions = [];
  if (query.communityId) conditions.push(eq(bitacoraEntries.communityId, query.communityId));
  if (query.accessPointId) {
    conditions.push(eq(bitacoraEntries.accessPointId, query.accessPointId));
  }
  if (query.shiftId) conditions.push(eq(bitacoraEntries.shiftId, query.shiftId));
  if (query.guardId) conditions.push(eq(bitacoraEntries.authorPersonId, query.guardId));
  if (query.type) conditions.push(eq(bitacoraEntries.type, query.type));
  if (query.result) {
    const condition = resultCondition(query.result);
    if (condition) conditions.push(condition);
  }
  if (query.types) {
    const allowed = bitacoraEntries.type.enumValues;
    const types = query.types
      .split(',')
      .map((value) => value.trim())
      .filter((value): value is (typeof allowed)[number] =>
        (allowed as readonly string[]).includes(value),
      );
    if (types.length > 0) conditions.push(inArray(bitacoraEntries.type, types));
  }
  if (query.excludeTypes) {
    const allowed = bitacoraEntries.type.enumValues;
    const excluded = query.excludeTypes
      .split(',')
      .map((value) => value.trim())
      .filter((value): value is (typeof allowed)[number] =>
        (allowed as readonly string[]).includes(value),
      );
    if (excluded.length > 0) conditions.push(notInArray(bitacoraEntries.type, excluded));
  }
  if (query.from) conditions.push(gte(bitacoraEntries.createdAt, new Date(query.from)));
  if (query.to) conditions.push(lte(bitacoraEntries.createdAt, new Date(query.to)));

  if (requester.isPlatformAdmin) {
    // Alcance global: sin `communityId` se leen todas las comunidades. Si el
    // cliente lo envía, la condición de arriba ya lo restringió.
  } else if (requester.role === 'org_admin') {
    const orgCommunities = await db
      .select({ id: communities.id })
      .from(communities)
      .where(eq(communities.organizationId, requester.orgId));
    const ids = orgCommunities.map((row) => row.id);
    if (ids.length === 0) {
      return {
        ok: true,
        data: { items: [], page: query.page, pageSize: query.pageSize, total: 0 },
      };
    }
    conditions.push(inArray(bitacoraEntries.communityId, ids));
  } else if (requester.role === 'community_admin') {
    if (!requester.communityId) return { ok: false, code: 'forbidden' };
    conditions.push(eq(bitacoraEntries.communityId, requester.communityId));
  } else if (requester.role === 'operator') {
    if (!requester.communityId) return { ok: false, code: 'forbidden' };
    conditions.push(eq(bitacoraEntries.communityId, requester.communityId));
  } else if (requester.role === 'guard') {
    const personId = await resolvePersonId(requester);
    if (!personId) return { ok: false, code: 'forbidden' };
    const segments = await db
      .select({ accessPointId: guardShiftSegments.accessPointId })
      .from(guardShiftSegments)
      .innerJoin(guardShifts, eq(guardShiftSegments.shiftId, guardShifts.id))
      .where(eq(guardShifts.guardPersonId, personId))
      .groupBy(guardShiftSegments.accessPointId);
    const ids = segments.map((row) => row.accessPointId);
    if (ids.length === 0) {
      return {
        ok: true,
        data: { items: [], page: query.page, pageSize: query.pageSize, total: 0 },
      };
    }
    conditions.push(inArray(bitacoraEntries.accessPointId, ids));
  } else {
    return { ok: false, code: 'forbidden' };
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [totalRow] = await db.select({ value: count() }).from(bitacoraEntries).where(where);
  const total = Number(totalRow?.value ?? 0);

  const direction = query.dir === 'asc' ? sql`asc` : sql`desc`;
  // Clave de grupo: el pase cuando existe; si no, la propia fila.
  const groupKey = sql`coalesce(${bitacoraEntries.passId}, ${bitacoraEntries.id})`;
  const groupDate =
    query.dir === 'asc'
      ? sql`min(${bitacoraEntries.createdAt}) over (partition by ${groupKey})`
      : sql`max(${bitacoraEntries.createdAt}) over (partition by ${groupKey})`;
  const sortExpression = bitacoraSortExpression(query.sort ?? 'date');
  const orderClauses =
    query.group === 'pass'
      ? [
          sql`${groupDate} ${direction} nulls last`,
          sql`${bitacoraEntries.createdAt} ${direction} nulls last`,
          sql`${bitacoraEntries.id} asc`,
        ]
      : [
          sql`${sortExpression} ${direction} nulls last`,
          sql`${bitacoraEntries.createdAt} desc`,
          sql`${bitacoraEntries.id} asc`,
        ];

  const rows = await db
    .select({
      entry: bitacoraEntries,
      communityName: communities.name,
      firstName: people.firstName,
      lastName: people.lastName,
      email: accounts.email,
    })
    .from(bitacoraEntries)
    .leftJoin(communities, eq(bitacoraEntries.communityId, communities.id))
    .leftJoin(people, eq(bitacoraEntries.authorPersonId, people.id))
    .leftJoin(accounts, eq(bitacoraEntries.authorAccountId, accounts.id))
    .where(where)
    .orderBy(...orderClauses)
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  const entryIds = rows.map((row) => row.entry.id);
  const passIds = [
    ...new Set(rows.map((row) => row.entry.passId).filter((id): id is string => Boolean(id))),
  ];
  const alertPassIds = new Set<string>();
  if (passIds.length > 0) {
    const openAlerts = await db
      .select({ passId: passAlerts.passId })
      .from(passAlerts)
      .where(and(inArray(passAlerts.passId, passIds), eq(passAlerts.status, 'open')));
    for (const alert of openAlerts) alertPassIds.add(alert.passId);
  }
  const commentCounts = new Map<string, number>();
  if (entryIds.length > 0) {
    const counts = await db
      .select({ entryId: bitacoraComments.entryId, value: count() })
      .from(bitacoraComments)
      .where(inArray(bitacoraComments.entryId, entryIds))
      .groupBy(bitacoraComments.entryId);
    for (const row of counts) commentCounts.set(row.entryId, Number(row.value));
  }

  const scanIds = [
    ...new Set(rows.map((row) => row.entry.passScanId).filter((id): id is string => Boolean(id))),
  ];
  const photoCounts = new Map<string, number>();
  if (scanIds.length > 0) {
    const grouped = await db
      .select({ scanId: scanPhotos.scanId, value: count() })
      .from(scanPhotos)
      .where(inArray(scanPhotos.scanId, scanIds))
      .groupBy(scanPhotos.scanId);
    for (const row of grouped) photoCounts.set(row.scanId, Number(row.value));
  }

  // Entradas anteriores al snapshot: se resuelve el contexto en lectura.
  const contexts = new Map<string, AuthorizerContext>();
  for (const row of rows) {
    const { authorizedByPersonId, authorizedByUnitPath, communityId } = row.entry;
    if (!authorizedByPersonId || authorizedByUnitPath) continue;
    const key = `${authorizedByPersonId}:${communityId}`;
    if (contexts.has(key)) continue;
    contexts.set(key, await resolveAuthorizerContext(authorizedByPersonId, communityId));
  }
  return {
    ok: true,
    data: {
      items: rows.map((row) => {
        const context = row.entry.authorizedByPersonId
          ? contexts.get(`${row.entry.authorizedByPersonId}:${row.entry.communityId}`)
          : undefined;
        return toEntryDto(
          row.entry,
          { firstName: row.firstName, lastName: row.lastName, email: row.email },
          commentCounts.get(row.entry.id) ?? 0,
          false,
          alertPassIds.has(row.entry.passId ?? ''),
          row.communityName ?? null,
          context ?? null,
          photoCounts.get(row.entry.passScanId ?? '') ?? 0,
        );
      }),
      page: query.page,
      pageSize: query.pageSize,
      total,
    },
  };
}

export async function getBitacoraEntry(
  requester: BitacoraRequester,
  entryId: string,
): Promise<BitacoraResult<BitacoraEntryDetailDto>> {
  const [entry] = await db
    .select()
    .from(bitacoraEntries)
    .where(eq(bitacoraEntries.id, entryId))
    .limit(1);

  if (!entry) return { ok: false, code: 'not_found' };
  if (!(await canReadEntry(requester, entry))) return { ok: false, code: 'forbidden' };

  const [community] = await db
    .select({ name: communities.name, timezone: communities.timezone })
    .from(communities)
    .where(eq(communities.id, entry.communityId))
    .limit(1);

  // Tipo de pase y usos al momento del movimiento. El turno del guardia sigue en
  // el JSON técnico: en la lectura rápida no aporta.
  let passType: (typeof accessPasses.$inferSelect)['type'] | null = null;
  let passUsage: { used: number; max: number } | null = null;
  let passWindow: string | null = null;
  if (entry.passId) {
    const [pass] = await db
      .select()
      .from(accessPasses)
      .where(eq(accessPasses.id, entry.passId))
      .limit(1);
    if (pass) {
      const max = pass.type === 'entry_only' ? 1 : pass.maxUses;
      const used =
        pass.recurrence === 'once' && pass.type !== 'entry_only'
          ? pass.exitCount
          : await countDailyUses(pass, community?.timezone ?? 'UTC', entry.createdAt);
      passType = pass.type;
      passUsage = { used: Math.min(used, max), max };
      passWindow = describeWindow(pass);
    }
  }

  // Duración del uso: la salida menos la entrada del mismo pase. En una entrada
  // se busca la salida más próxima; si no existe, el uso sigue abierto.
  let passDurationSeconds: number | null = null;
  if (entry.passId && (entry.type === 'pass_entry' || entry.type === 'pass_exit')) {
    const counterpart =
      entry.type === 'pass_exit'
        ? await db
            .select({ createdAt: bitacoraEntries.createdAt })
            .from(bitacoraEntries)
            .where(
              and(
                eq(bitacoraEntries.passId, entry.passId),
                eq(bitacoraEntries.type, 'pass_entry'),
                lt(bitacoraEntries.createdAt, entry.createdAt),
              ),
            )
            .orderBy(desc(bitacoraEntries.createdAt))
            .limit(1)
        : await db
            .select({ createdAt: bitacoraEntries.createdAt })
            .from(bitacoraEntries)
            .where(
              and(
                eq(bitacoraEntries.passId, entry.passId),
                eq(bitacoraEntries.type, 'pass_exit'),
                gt(bitacoraEntries.createdAt, entry.createdAt),
              ),
            )
            .orderBy(asc(bitacoraEntries.createdAt))
            .limit(1);

    const other = counterpart[0];
    if (other) {
      const start =
        entry.type === 'pass_exit' ? other.createdAt.getTime() : entry.createdAt.getTime();
      const end =
        entry.type === 'pass_exit' ? entry.createdAt.getTime() : other.createdAt.getTime();
      passDurationSeconds = Math.max(0, Math.round((end - start) / 1000));
    }
  }
  const author = await loadAuthor(entry);

  // El consentimiento vive en el pase: la entrada sólo guarda a qué pase
  // pertenece. Se muestra en el detalle para poder probar cuándo y cómo se
  // autorizó el tratamiento.
  const consent = entry.passId
    ? ((
        await db
          .select({
            acceptedAt: accessPasses.consentAcceptedAt,
            mode: accessPasses.consentMode,
            policyVersion: accessPasses.consentPolicyVersion,
          })
          .from(accessPasses)
          .where(eq(accessPasses.id, entry.passId))
          .limit(1)
      )[0] ?? null)
    : null;

  // La alerta de salida pendiente se resuelve a mano desde este detalle, así que
  // viaja su id cuando sigue abierta.
  const [openAlert] = entry.passId
    ? await db
        .select({ id: passAlerts.id })
        .from(passAlerts)
        .where(and(eq(passAlerts.passId, entry.passId), eq(passAlerts.status, 'open')))
        .limit(1)
    : [];

  const comments = await db
    .select({
      comment: bitacoraComments,
      firstName: people.firstName,
      lastName: people.lastName,
      email: accounts.email,
    })
    .from(bitacoraComments)
    .leftJoin(people, eq(bitacoraComments.authorPersonId, people.id))
    .leftJoin(accounts, eq(bitacoraComments.authorAccountId, accounts.id))
    .where(eq(bitacoraComments.entryId, entryId))
    .orderBy(bitacoraComments.createdAt);

  const commentDtos: BitacoraCommentDto[] = comments.map((row) => ({
    id: row.comment.id,
    authorName: authorName(row.firstName, row.lastName, row.email),
    body: row.comment.body,
    createdAt: row.comment.createdAt.toISOString(),
  }));

  const detailContext = entry.authorizedByPersonId
    ? await resolveAuthorizerContext(entry.authorizedByPersonId, entry.communityId)
    : null;
  const [detailPhotos] = entry.passScanId
    ? await db
        .select({ value: count() })
        .from(scanPhotos)
        .where(eq(scanPhotos.scanId, entry.passScanId))
    : [{ value: 0 }];

  return {
    ok: true,
    data: {
      ...toEntryDto(
        entry,
        author,
        commentDtos.length,
        canReadVisitorDocument(requester),
        false,
        community?.name ?? null,
        detailContext,
        Number(detailPhotos?.value ?? 0),
      ),
      passType,
      passUsage,
      passWindow,
      passDurationSeconds,
      comments: commentDtos,
      consent: consent
        ? {
            acceptedAt: consent.acceptedAt ? consent.acceptedAt.toISOString() : null,
            mode: consent.mode,
            policyVersion: consent.policyVersion,
          }
        : null,
      alertId: openAlert?.id ?? null,
    },
  };
}

export async function createManualEntry(
  requester: BitacoraRequester,
  input: CreateBitacoraEntryDto,
): Promise<BitacoraResult<BitacoraEntryDetailDto>> {
  if (requester.role === 'operator' || requester.role === 'resident') {
    return { ok: false, code: 'forbidden' };
  }

  const accessPoint = await loadAccessPoint(input.accessPointId);
  if (!accessPoint) return { ok: false, code: 'not_found' };

  if (requester.role === 'guard') {
    if (!accessPoint.active) return { ok: false, code: 'invalid' };
    if (!(await guardHasOpenSegment(requester, accessPoint.id))) {
      return { ok: false, code: 'forbidden' };
    }
    if (requester.communityId !== accessPoint.communityId) {
      return { ok: false, code: 'forbidden' };
    }
  } else if (requester.role === 'community_admin') {
    if (requester.communityId !== accessPoint.communityId) {
      return { ok: false, code: 'forbidden' };
    }
  } else if (requester.role === 'org_admin') {
    const [community] = await db
      .select({ organizationId: communities.organizationId })
      .from(communities)
      .where(eq(communities.id, accessPoint.communityId))
      .limit(1);
    if (!community || community.organizationId !== requester.orgId) {
      return { ok: false, code: 'forbidden' };
    }
  } else if (requester.isPlatformAdmin) {
    return { ok: false, code: 'forbidden' };
  } else {
    return { ok: false, code: 'forbidden' };
  }

  const personId = await resolvePersonId(requester);
  const row = await insertBitacoraEntry(db, {
    communityId: accessPoint.communityId,
    accessPointId: accessPoint.id,
    accessPointName: accessPoint.name,
    shiftId: null,
    type: 'manual',
    source: 'dashboard',
    authorPersonId: personId,
    authorAccountId: requester.accountId ?? null,
    summary: input.summary,
    details: input.details ?? {},
  });

  const detail = await getBitacoraEntry(requester, row.id);
  return detail;
}

export async function addComment(
  requester: BitacoraRequester,
  entryId: string,
  input: CreateBitacoraCommentDto,
): Promise<BitacoraResult<BitacoraCommentDto>> {
  const [entry] = await db
    .select()
    .from(bitacoraEntries)
    .where(eq(bitacoraEntries.id, entryId))
    .limit(1);

  if (!entry) return { ok: false, code: 'not_found' };
  if (!(await canReadEntry(requester, entry))) return { ok: false, code: 'forbidden' };
  // La bitácora de plataforma es de solo lectura.
  if (requester.isPlatformAdmin) return { ok: false, code: 'forbidden' };

  if (requester.role === 'guard') {
    if (!(await guardHasOpenSegment(requester, entry.accessPointId))) {
      return { ok: false, code: 'forbidden' };
    }
  }

  const personId = await resolvePersonId(requester);
  const [row] = await db
    .insert(bitacoraComments)
    .values({
      entryId,
      authorPersonId: personId,
      authorAccountId: requester.accountId ?? null,
      body: input.body,
    })
    .returning();

  const [author] = await db
    .select({
      firstName: people.firstName,
      lastName: people.lastName,
      email: accounts.email,
    })
    .from(people)
    .leftJoin(accounts, eq(accounts.personId, people.id))
    .where(eq(people.id, personId ?? ''))
    .limit(1);

  return {
    ok: true,
    data: {
      id: row.id,
      authorName: authorName(
        author?.firstName ?? null,
        author?.lastName ?? null,
        author?.email ?? null,
      ),
      body: row.body,
      createdAt: row.createdAt.toISOString(),
    },
  };
}

/** Guardias disponibles para el filtro de la bitácora, dentro del alcance. */
export async function listBitacoraGuards(
  requester: BitacoraRequester,
  communityId?: string,
): Promise<BitacoraResult<{ items: Array<{ id: string; name: string }> }>> {
  if (requester.role === 'resident') return { ok: false, code: 'forbidden' };

  const conditions = [
    eq(memberships.role, 'guard'),
    eq(memberships.status, 'active'),
    ...(communityId ? [eq(memberships.communityId, communityId)] : []),
  ];

  if (requester.isPlatformAdmin) {
    // Alcance global: todas las guardias activas.
  } else if (requester.role === 'org_admin') {
    conditions.push(eq(memberships.organizationId, requester.orgId));
  } else {
    if (!requester.communityId) return { ok: false, code: 'forbidden' };
    conditions.push(eq(memberships.communityId, requester.communityId));
  }

  const rows = await db
    .selectDistinct({
      id: memberships.personId,
      firstName: people.firstName,
      lastName: people.lastName,
    })
    .from(memberships)
    .innerJoin(people, eq(memberships.personId, people.id))
    .where(and(...conditions))
    .orderBy(people.firstName, people.lastName);

  return {
    ok: true,
    data: {
      items: rows.map((row) => ({
        id: row.id,
        name: [row.firstName, row.lastName].filter(Boolean).join(' ') || 'Sin nombre',
      })),
    },
  };
}
