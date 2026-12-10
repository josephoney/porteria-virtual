import { and, desc, eq, gte, isNull, sql } from 'drizzle-orm';
import { createDb } from '@porteria/database';
import {
  accessPasses,
  accessPoints,
  communities,
  guardShiftSegments,
  guardShifts,
  memberships,
  passAlerts,
  passScans,
  people,
} from '@porteria/database/schema';
import { createEventEnvelope } from '@porteria/shared';
import type {
  PassCompanion,
  PassRuleSummary,
  PassStatus,
  ScanAction,
  ScanDecisionResponse,
  ScanPassResponse,
  ScanStatus,
} from '@porteria/shared';
import config from '../config.js';
import { insertBitacoraEntry } from './bitacora.service.js';
import { publishPassEvent } from '../lib/pass-bus.js';
import { maskDocument } from '../lib/mask-document.js';
import { PRIVACY_POLICY_VERSION } from '../lib/privacy-policy.js';
import { buildLocationPath } from './location-path.service.js';
import { resolveDestinationById } from './pass-destination.service.js';
import { enqueueEvent } from './outbox.service.js';
import type { PassResult } from './pass-errors.js';
import { verifyPassQrToken } from './pass-qr-token.service.js';
import {
  buildPassRule,
  describeSchedule,
  evaluateEntryAccess,
  loadCommunityTimezone as loadTimezone,
} from './pass-schedule.service.js';
import type { PassRequester } from './pass.service.js';

const db = createDb();

type AccessPassRow = typeof accessPasses.$inferSelect;
type PassScanRow = typeof passScans.$inferSelect;

export interface ScanListQuery {
  page: number;
  pageSize: number;
  status?: ScanStatus;
  action?: ScanAction;
}

export interface ScanListResult {
  items: Array<PassScanRow & { locationPath: string }>;
  page: number;
  pageSize: number;
  total: number;
}

interface ShiftContext {
  shiftId: string;
  accessPointId: string;
  accessPointName: string;
  direction: 'entry' | 'exit' | 'both';
  communityId: string;
}

async function resolvePersonId(requester: PassRequester): Promise<string | null> {
  if (requester.personId) return requester.personId;
  if (!requester.membershipId || requester.membershipId === 'platform') return null;
  const [row] = await db
    .select({ personId: memberships.personId })
    .from(memberships)
    .where(eq(memberships.id, requester.membershipId))
    .limit(1);
  return row?.personId ?? null;
}

async function loadPass(passId: string): Promise<AccessPassRow | null> {
  const [row] = await db.select().from(accessPasses).where(eq(accessPasses.id, passId)).limit(1);
  return row ?? null;
}

async function loadAuthorizerName(personId: string): Promise<string> {
  const [row] = await db
    .select({ firstName: people.firstName, lastName: people.lastName })
    .from(people)
    .where(eq(people.id, personId))
    .limit(1);
  return row ? `${row.firstName} ${row.lastName}`.trim() : '';
}

async function loadCommunityName(communityId: string): Promise<string> {
  const [row] = await db
    .select({ name: communities.name })
    .from(communities)
    .where(eq(communities.id, communityId))
    .limit(1);
  return row?.name ?? '';
}

function toVisitor(pass: AccessPassRow) {
  return {
    firstName: pass.visitorFirstName,
    lastName: pass.visitorLastName,
    document: pass.visitorDocument,
  };
}

function toSchedule(pass: AccessPassRow) {
  return {
    validFrom: pass.validFrom.toISOString(),
    validUntil: pass.validUntil.toISOString(),
    timeFrom: pass.timeFrom,
    timeTo: pass.timeTo,
  };
}

/** A note is optional: whitespace-only means "no note" for storage and audit. */
function normalizeNote(note: string | undefined): string | null {
  const value = note?.trim();
  return value ? value : null;
}

async function loadOpenShiftContext(personId: string): Promise<ShiftContext | null> {
  const [row] = await db
    .select({
      shiftId: guardShifts.id,
      communityId: guardShifts.communityId,
      accessPointId: accessPoints.id,
      accessPointName: accessPoints.name,
      direction: accessPoints.direction,
    })
    .from(guardShifts)
    .innerJoin(
      guardShiftSegments,
      and(eq(guardShiftSegments.shiftId, guardShifts.id), isNull(guardShiftSegments.endedAt)),
    )
    .innerJoin(accessPoints, eq(guardShiftSegments.accessPointId, accessPoints.id))
    .where(and(eq(guardShifts.guardPersonId, personId), eq(guardShifts.status, 'open')))
    .limit(1);
  return row ?? null;
}

async function loadOpenShiftContextAt(
  personId: string,
  accessPointId: string,
): Promise<ShiftContext | null> {
  const [row] = await db
    .select({
      shiftId: guardShifts.id,
      communityId: guardShifts.communityId,
      accessPointId: accessPoints.id,
      accessPointName: accessPoints.name,
      direction: accessPoints.direction,
    })
    .from(guardShifts)
    .innerJoin(
      guardShiftSegments,
      and(eq(guardShiftSegments.shiftId, guardShifts.id), isNull(guardShiftSegments.endedAt)),
    )
    .innerJoin(accessPoints, eq(guardShiftSegments.accessPointId, accessPoints.id))
    .where(
      and(
        eq(guardShifts.guardPersonId, personId),
        eq(guardShifts.status, 'open'),
        eq(accessPoints.id, accessPointId),
      ),
    )
    .limit(1);
  return row ?? null;
}

function deniedResponse(
  pass: AccessPassRow,
  action: ScanAction,
  reason: string,
  locationPath: string,
  authorizedByName: string,
  context: ShiftContext,
  bitacoraEntryId: string | null,
  communityName: string,
): ScanPassResponse {
  return {
    scanId: null,
    authorized: false,
    action,
    result: 'denied',
    reason,
    visitor: toVisitor(pass),
    companions: pass.companions,
    vehiclePlate: pass.vehiclePlate,
    locationPath,
    communityName,
    authorizedByName,
    schedule: toSchedule(pass),
    presenceState: pass.presenceState,
    status: null,
    accessPointId: context.accessPointId,
    accessPointName: context.accessPointName,
    shiftId: context.shiftId,
    bitacoraEntryId,
  };
}

async function writeDeniedEntry(
  requester: PassRequester,
  personId: string,
  context: ShiftContext,
  pass: AccessPassRow | null,
  action: ScanAction | null,
  reason: string,
  details: Record<string, unknown> = {},
): Promise<string | null> {
  try {
    const destination = pass ? await resolveDestinationById(pass.locationUnitId) : null;
    const destinationPath =
      destination?.path ?? (pass ? ((await buildLocationPath(pass.locationUnitId)) ?? '') : null);
    const authorizedByName = pass ? await loadAuthorizerName(pass.authorizedByPersonId) : null;
    const row = await insertBitacoraEntry(db, {
      communityId: context.communityId,
      accessPointId: context.accessPointId,
      accessPointName: context.accessPointName,
      destinationLocationUnitId: pass?.locationUnitId ?? null,
      destinationPath,
      authorizedByPersonId: pass?.authorizedByPersonId ?? null,
      authorizedByName,
      shiftId: context.shiftId,
      type: 'scan_denied',
      source: 'app',
      authorPersonId: personId,
      authorAccountId: requester.accountId ?? null,
      passId: pass?.id ?? null,
      summary: `Escaneo denegado: ${reason}`,
      details: {
        reason,
        action,
        ...(pass
          ? {
              visitor: toVisitor(pass),
              companions: pass.companions,
              vehiclePlate: pass.vehiclePlate,
              destinationName: destination?.name ?? null,
              destinationKind: destination?.kind ?? null,
              rule: describeSchedule(pass),
            }
          : {}),
        ...details,
      },
    });
    return row.id;
  } catch {
    return null;
  }
}

export async function scanPass(
  requester: PassRequester,
  token: string,
): Promise<PassResult<ScanPassResponse>> {
  const personId = await resolvePersonId(requester);
  if (!personId) return { ok: false, code: 'forbidden' };

  const context = await loadOpenShiftContext(personId);
  if (!context) return { ok: false, code: 'no_active_shift' };

  let payload: ReturnType<typeof verifyPassQrToken>;
  try {
    payload = verifyPassQrToken(token);
  } catch {
    await writeDeniedEntry(requester, personId, context, null, null, 'invalid_or_expired_token');
    return { ok: false, code: 'invalid_or_expired_token' };
  }

  const pass = await loadPass(payload.passId);
  if (!pass) {
    await writeDeniedEntry(requester, personId, context, null, null, 'invalid_or_expired_token', {
      tokenJti: payload.jti,
    });
    return { ok: false, code: 'invalid_or_expired_token' };
  }

  if (pass.communityId !== context.communityId) {
    await writeDeniedEntry(requester, personId, context, pass, null, 'foreign_community', {
      tokenJti: payload.jti,
    });
    return { ok: false, code: 'foreign_community' };
  }

  const now = new Date();
  const action: ScanAction = pass.presenceState === 'inside' ? 'exit' : 'entry';
  const [timezone, communityName] = await Promise.all([
    loadTimezone(pass.communityId),
    loadCommunityName(pass.communityId),
  ]);
  const locationPath = (await buildLocationPath(pass.locationUnitId)) ?? '';
  const authorizedByName = await loadAuthorizerName(pass.authorizedByPersonId);

  const denied = async (reason: string) => {
    const entryId = await writeDeniedEntry(requester, personId, context, pass, action, reason, {
      tokenJti: payload.jti,
    });
    return {
      ok: true as const,
      data: deniedResponse(
        pass,
        action,
        reason,
        locationPath,
        authorizedByName,
        context,
        entryId,
        communityName,
      ),
    };
  };

  if (context.direction !== 'both' && context.direction !== action) {
    return denied('wrong_direction');
  }
  if (pass.status === 'used') return denied('pass_used');
  if (pass.status === 'revoked') return denied('revoked');
  if (pass.status === 'expired' && action !== 'exit') return denied('expired');
  // The scan rejects early with the exact reason; `confirmScan` re-evaluates the
  // same rule because only the confirmation writes state and consumes a use.
  if (action === 'entry') {
    const denial = await evaluateEntryAccess(pass, now, timezone);
    if (denial) return denied(denial);
  }

  let scan: PassScanRow;
  try {
    const [inserted] = await db
      .insert(passScans)
      .values({
        passId: pass.id,
        guardPersonId: personId,
        guardAccountId: requester.accountId ?? null,
        communityId: pass.communityId,
        locationUnitId: pass.locationUnitId,
        structureId: pass.structureId,
        visitorFirstName: pass.visitorFirstName,
        visitorLastName: pass.visitorLastName,
        visitorDocument: pass.visitorDocument,
        vehiclePlate: pass.vehiclePlate,
        action,
        origin: 'qr',
        result: 'authorized',
        tokenJti: payload.jti,
        status: 'pending',
        scannedAt: now,
        shiftId: context.shiftId,
        accessPointId: context.accessPointId,
        accessPointName: context.accessPointName,
      })
      .returning();
    scan = inserted;
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      await writeDeniedEntry(requester, personId, context, pass, action, 'token_already_used', {
        tokenJti: payload.jti,
      });
      return { ok: false, code: 'token_already_used' };
    }
    throw error;
  }

  return {
    ok: true,
    data: {
      scanId: scan.id,
      authorized: true,
      action,
      result: 'authorized',
      reason: null,
      visitor: toVisitor(pass),
      companions: pass.companions,
      vehiclePlate: pass.vehiclePlate,
      locationPath,
      communityName,
      authorizedByName,
      schedule: toSchedule(pass),
      presenceState: pass.presenceState,
      status: 'pending',
      accessPointId: context.accessPointId,
      accessPointName: context.accessPointName,
      shiftId: context.shiftId,
      bitacoraEntryId: null,
    },
  };
}

export async function confirmScan(
  requester: PassRequester,
  scanId: string,
  note?: string,
): Promise<PassResult<ScanDecisionResponse>> {
  const trimmedNote = normalizeNote(note);
  const [scan] = await db.select().from(passScans).where(eq(passScans.id, scanId)).limit(1);
  if (!scan) return { ok: false, code: 'not_found' };
  if (scan.status !== 'pending') return { ok: false, code: 'scan_already_processed' };

  const personId = await resolvePersonId(requester);
  if (!personId) return { ok: false, code: 'forbidden' };

  const context = scan.accessPointId
    ? await loadOpenShiftContextAt(personId, scan.accessPointId)
    : await loadOpenShiftContext(personId);
  if (!context) {
    const hasShift = await loadOpenShiftContext(personId);
    return { ok: false, code: hasShift ? 'not_on_shift_at_access_point' : 'no_active_shift' };
  }

  const now = new Date();
  if (now.getTime() - scan.scannedAt.getTime() > config.passes.scanPendingTtlSeconds * 1000) {
    const [expired] = await db
      .update(passScans)
      .set({ status: 'expired' })
      .where(and(eq(passScans.id, scanId), eq(passScans.status, 'pending')))
      .returning();
    if (!expired) return { ok: false, code: 'scan_already_processed' };
    await writeDeniedEntry(requester, personId, context, null, null, 'scan_expired');
    return { ok: false, code: 'scan_expired' };
  }

  const [pass] = await db
    .select()
    .from(accessPasses)
    .where(eq(accessPasses.id, scan.passId))
    .limit(1);
  if (!pass) return { ok: false, code: 'not_found' };

  if (pass.status === 'used' || pass.status === 'revoked') {
    await writeDeniedEntry(requester, personId, context, pass, scan.action, 'pass_expired');
    return { ok: false, code: 'pass_expired' };
  }
  if (pass.status === 'expired' && scan.action !== 'exit') {
    await writeDeniedEntry(requester, personId, context, pass, scan.action, 'pass_expired');
    return { ok: false, code: 'pass_expired' };
  }

  if (scan.action === 'entry') {
    const timezone = await loadTimezone(pass.communityId);
    const denial = await evaluateEntryAccess(pass, now, timezone);
    if (denial) {
      await writeDeniedEntry(requester, personId, context, pass, scan.action, denial);
      return { ok: false, code: denial };
    }
  }

  const nextPresence = scan.action === 'entry' ? 'inside' : 'outside';
  // A use is a completed pair, so the pass is consumed when the exit count
  // reaches the declared uses. An entry never consumes on its own.
  const nextStatus: PassStatus =
    scan.action === 'entry'
      ? pass.type === 'entry_only'
        ? 'used'
        : pass.status
      : pass.type === 'entry_only' ||
          (pass.recurrence === 'once' && pass.exitCount + 1 >= pass.maxUses)
        ? 'used'
        : 'active';

  let bitacoraEntryId: string | null = null;

  try {
    await db.transaction(async (tx) => {
      const [updatedScan] = await tx
        .update(passScans)
        .set({
          status: 'confirmed',
          confirmedAt: now,
          result: 'authorized',
          note: trimmedNote,
          confirmedByPersonId: personId,
          confirmedByAccountId: requester.accountId ?? null,
          ...(scan.accessPointId
            ? {}
            : {
                accessPointId: context.accessPointId,
                accessPointName: context.accessPointName,
                shiftId: context.shiftId,
              }),
        })
        .where(and(eq(passScans.id, scanId), eq(passScans.status, 'pending')))
        .returning();
      if (!updatedScan) throw new Error('scan_already_processed');

      if (scan.action === 'entry') {
        await tx
          .update(accessPasses)
          .set({
            presenceState: 'inside',
            entryAt: now,
            entryCount: sql`${accessPasses.entryCount} + 1`,
            status: nextStatus,
            updatedAt: now,
          })
          .where(eq(accessPasses.id, pass.id));
      } else {
        await tx
          .update(accessPasses)
          .set({
            presenceState: 'outside',
            exitAt: now,
            exitCount: sql`${accessPasses.exitCount} + 1`,
            status: nextStatus,
            updatedAt: now,
          })
          .where(eq(accessPasses.id, pass.id));

        await tx
          .update(passAlerts)
          .set({ status: 'resolved', resolvedAt: now, resolvedByPersonId: personId })
          .where(and(eq(passAlerts.passId, pass.id), eq(passAlerts.status, 'open')));
      }

      await enqueueEvent(
        tx,
        createEventEnvelope({
          eventType: scan.action === 'entry' ? 'pass.entry' : 'pass.exit',
          organizationId: requester.orgId,
          communityId: pass.communityId,
          actorId: requester.sub,
          actorRole: requester.role,
          payload: { passId: pass.id, scanId, action: scan.action },
        }),
      );

      const destination = await resolveDestinationById(pass.locationUnitId);
      const destinationPath =
        destination?.path ?? (await buildLocationPath(pass.locationUnitId)) ?? '';

      const entry = await insertBitacoraEntry(tx, {
        communityId: context.communityId,
        accessPointId: context.accessPointId,
        accessPointName: context.accessPointName,
        destinationLocationUnitId: pass.locationUnitId,
        destinationPath,
        authorizedByPersonId: pass.authorizedByPersonId,
        authorizedByName: await loadAuthorizerName(pass.authorizedByPersonId),
        shiftId: context.shiftId,
        type: scan.action === 'entry' ? 'pass_entry' : 'pass_exit',
        source: 'app',
        authorPersonId: personId,
        authorAccountId: requester.accountId ?? null,
        passId: pass.id,
        passScanId: scanId,
        summary:
          scan.action === 'entry'
            ? `Ingresó ${pass.visitorFirstName} ${pass.visitorLastName}`
            : `Salió ${pass.visitorFirstName} ${pass.visitorLastName}`,
        details: {
          action: scan.action,
          visitor: toVisitor(pass),
          companions: pass.companions,
          vehiclePlate: pass.vehiclePlate,
          locationUnitId: pass.locationUnitId,
          structureId: pass.structureId,
          authorizedByPersonId: pass.authorizedByPersonId,
          locationPath: destinationPath,
          destinationName: destination?.name ?? null,
          destinationKind: destination?.kind ?? null,
          rule: describeSchedule(pass),
          note: trimmedNote,
        },
      });
      bitacoraEntryId = entry.id;
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'scan_already_processed') {
      return { ok: false, code: 'scan_already_processed' };
    }
    throw error;
  }

  // The resident's history should flip on the spot: the guard just opened the
  // gate for a pass they authorized.
  if (pass.createdByPersonId) {
    publishPassEvent({ personId: pass.createdByPersonId, passId: pass.id, status: pass.status });
  }

  return {
    ok: true,
    data: {
      scanId,
      status: 'confirmed',
      action: scan.action,
      passStatus: nextStatus,
      presenceState: nextPresence,
      bitacoraEntryId,
    },
  };
}

export async function rejectScan(
  requester: PassRequester,
  scanId: string,
  reason?: string,
  note?: string,
): Promise<PassResult<ScanDecisionResponse>> {
  const trimmedNote = normalizeNote(note);
  // The observation doubles as the reason when the guard wrote one; otherwise
  // the machine code `denied_by_guard` keeps the existing wording.
  const trimmedReason = normalizeNote(reason) ?? trimmedNote ?? 'denied_by_guard';
  const [scan] = await db.select().from(passScans).where(eq(passScans.id, scanId)).limit(1);
  if (!scan) return { ok: false, code: 'not_found' };

  const [pass] = await db
    .select()
    .from(accessPasses)
    .where(eq(accessPasses.id, scan.passId))
    .limit(1);
  if (!pass) return { ok: false, code: 'not_found' };

  const personId = await resolvePersonId(requester);
  if (!personId) return { ok: false, code: 'forbidden' };

  const context = scan.accessPointId
    ? await loadOpenShiftContextAt(personId, scan.accessPointId)
    : await loadOpenShiftContext(personId);
  if (!context) {
    const hasShift = await loadOpenShiftContext(personId);
    return { ok: false, code: hasShift ? 'not_on_shift_at_access_point' : 'no_active_shift' };
  }

  let bitacoraEntryId: string | null = null;

  try {
    await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(passScans)
        .set({
          status: 'rejected',
          confirmedAt: new Date(),
          reason: trimmedReason,
          note: trimmedNote,
          confirmedByPersonId: personId,
          confirmedByAccountId: requester.accountId ?? null,
        })
        .where(and(eq(passScans.id, scanId), eq(passScans.status, 'pending')))
        .returning();
      if (!updated) throw new Error('scan_already_processed');

      // Una entrada denegada deja el QR en pausa: el visitante no puede volver a
      // intentarlo con el mismo código hasta que el residente lo reactive.
      if (scan.action === 'entry') {
        await tx
          .update(accessPasses)
          .set({
            qrPausedAt: new Date(),
            qrPausedReason: trimmedReason.slice(0, 40),
            updatedAt: new Date(),
          })
          .where(eq(accessPasses.id, pass.id));
      }

      await enqueueEvent(
        tx,
        createEventEnvelope({
          eventType: 'pass.rejected',
          organizationId: requester.orgId,
          communityId: pass.communityId,
          actorId: requester.sub,
          actorRole: requester.role,
          payload: { passId: pass.id, scanId, reason: trimmedReason, note: trimmedNote },
        }),
      );

      const destination = await resolveDestinationById(pass.locationUnitId);
      const destinationPath =
        destination?.path ?? (await buildLocationPath(pass.locationUnitId)) ?? '';

      const entry = await insertBitacoraEntry(tx, {
        communityId: context.communityId,
        accessPointId: context.accessPointId,
        accessPointName: context.accessPointName,
        destinationLocationUnitId: pass.locationUnitId,
        destinationPath,
        authorizedByPersonId: pass.authorizedByPersonId,
        authorizedByName: await loadAuthorizerName(pass.authorizedByPersonId),
        shiftId: context.shiftId,
        type: 'pass_rejected',
        source: 'app',
        authorPersonId: personId,
        authorAccountId: requester.accountId ?? null,
        passId: pass.id,
        passScanId: scanId,
        summary: `Ingreso rechazado: ${pass.visitorFirstName} ${pass.visitorLastName}`,
        details: {
          reason: trimmedReason,
          note: trimmedNote,
          action: scan.action,
          visitor: toVisitor(pass),
          companions: pass.companions,
          vehiclePlate: pass.vehiclePlate,
          locationPath: destinationPath,
          destinationName: destination?.name ?? null,
          destinationKind: destination?.kind ?? null,
          rule: describeSchedule(pass),
        },
      });
      bitacoraEntryId = entry.id;
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'scan_already_processed') {
      return { ok: false, code: 'scan_already_processed' };
    }
    throw error;
  }

  // A rejection does not change the status, but the owner still wants to know
  // that someone tried to use the pass.
  if (pass.createdByPersonId) {
    publishPassEvent({ personId: pass.createdByPersonId, passId: pass.id, status: pass.status });
  }

  return {
    ok: true,
    data: {
      scanId,
      status: 'rejected',
      action: scan.action,
      passStatus: pass.status,
      presenceState: pass.presenceState,
      bitacoraEntryId,
    },
  };
}

export async function listScans(
  requester: PassRequester,
  query: ScanListQuery,
): Promise<PassResult<ScanListResult>> {
  const personId = await resolvePersonId(requester);
  if (!personId) return { ok: false, code: 'forbidden' };

  const filters = [eq(passScans.guardPersonId, personId)];
  if (query.status) filters.push(eq(passScans.status, query.status));
  if (query.action) filters.push(eq(passScans.action, query.action));
  const where = and(...filters);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(passScans)
    .where(where);

  const rows = await db
    .select()
    .from(passScans)
    .where(where)
    .orderBy(desc(passScans.scannedAt))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  const paths = new Map<string, string>();
  for (const row of rows) {
    if (!paths.has(row.locationUnitId)) {
      paths.set(row.locationUnitId, (await buildLocationPath(row.locationUnitId)) ?? '');
    }
  }

  return {
    ok: true,
    data: {
      items: rows.map((row) => ({
        ...row,
        // El historial es consulta, no verificación: la cédula ya cumplió su
        // función en el escaneo y no vuelve a exponerse.
        visitorDocument: maskDocument(row.visitorDocument),
        locationPath: paths.get(row.locationUnitId) ?? '',
      })),
      page: query.page,
      pageSize: query.pageSize,
      total: Number(countRow?.count ?? 0),
    },
  };
}

/** Documents arrive typed or read from a barcode; both must match the stored one. */
function normalizeDocument(value: string) {
  return value.replace(/[^0-9a-zA-Z]/g, '').toLowerCase();
}

export interface IdentityCandidate {
  passId: string;
  visitorFirstName: string;
  visitorLastName: string;
  visitorDocument: string;
  type: string;
  status: string;
  presenceState: string;
  maxUses: number;
  exitCount: number;
  validFrom: Date;
  validUntil: Date;
  destinationName: string;
  destinationPath: string;
  /**
   * The same readable rule the resident sees, including how many uses are left
   * today. The guard needs it before deciding, not after denying.
   */
  rule: PassRuleSummary;
  /** People arriving with the primary visitor, checked against their documents. */
  companions: PassCompanion[];
}

/**
 * Finds the authorizations of a visitor by the document registered on the pass.
 *
 * It returns candidates, never a verdict: a document number is public knowledge,
 * so the decision stays with the guard who is holding the physical card.
 */
export async function searchAuthorizationsByDocument(
  requester: PassRequester,
  document: string,
): Promise<PassResult<IdentityCandidate[]>> {
  const personId = await resolvePersonId(requester);
  if (!personId) return { ok: false, code: 'forbidden' };

  const context = await loadOpenShiftContext(personId);
  if (!context) return { ok: false, code: 'no_active_shift' };

  const normalized = normalizeDocument(document);
  if (normalized.length < 4) return { ok: false, code: 'invalid' };

  const now = new Date();
  const rows = await db
    .select()
    .from(accessPasses)
    .where(
      and(
        eq(accessPasses.communityId, context.communityId),
        // The stored document may carry dots or spaces: compare the bare digits.
        sql`regexp_replace(lower(${accessPasses.visitorDocument}), '[^0-9a-z]', '', 'g') = ${normalized}`,
        gte(accessPasses.validUntil, now),
        // A consumed pass is not offered: for the guard it looks exactly like a
        // document with no authorization, and showing it only invites a denial
        // that cannot change anything.
        eq(accessPasses.status, 'active'),
      ),
    )
    .orderBy(desc(accessPasses.validFrom))
    .limit(10);

  const timezone = rows.length > 0 ? await loadTimezone(context.communityId) : 'UTC';
  const candidates: IdentityCandidate[] = [];
  for (const row of rows) {
    const destination = await resolveDestinationById(row.locationUnitId);
    candidates.push({
      passId: row.id,
      visitorFirstName: row.visitorFirstName,
      visitorLastName: row.visitorLastName,
      visitorDocument: row.visitorDocument,
      type: row.type,
      status: row.status,
      presenceState: row.presenceState,
      maxUses: row.maxUses,
      exitCount: row.exitCount,
      validFrom: row.validFrom,
      validUntil: row.validUntil,
      destinationName: destination?.name ?? '',
      destinationPath: destination?.path ?? '',
      rule: await buildPassRule(row, timezone, now),
      companions: row.companions ?? [],
    });
  }

  return { ok: true, data: candidates };
}

/**
 * Registers an entry verified by document instead of by QR.
 *
 * La verificación por documento se audita en la bitácora con
 * `source: 'manual_identity'`, pero no crea una fila en `pass_scans`: esa tabla
 * exige un `token_jti` que sólo existe cuando el visitante presenta un QR. Por
 * eso el origen `document` no se puede registrar en un escaneo que no existe.
 */
export async function confirmIdentityEntry(
  requester: PassRequester,
  passId: string,
  action: 'entry' | 'exit' = 'entry',
): Promise<PassResult<{ passId: string; status: PassStatus; bitacoraEntryId: string | null }>> {
  const personId = await resolvePersonId(requester);
  if (!personId) return { ok: false, code: 'forbidden' };

  const context = await loadOpenShiftContext(personId);
  if (!context) return { ok: false, code: 'no_active_shift' };

  const [pass] = await db.select().from(accessPasses).where(eq(accessPasses.id, passId)).limit(1);
  if (!pass) return { ok: false, code: 'not_found' };
  if (pass.communityId !== context.communityId) return { ok: false, code: 'foreign_community' };
  if (pass.status === 'revoked') return { ok: false, code: 'pass_used' };
  // One person, one presence: two visitors with the same document cannot be
  // inside at the same time, and an exit cannot be recorded for someone outside.
  if (action === 'entry' && pass.presenceState === 'inside') {
    return { ok: false, code: 'conflict' };
  }
  if (action === 'exit' && pass.presenceState !== 'inside') {
    return { ok: false, code: 'conflict' };
  }
  if (action === 'entry' && pass.status === 'used') return { ok: false, code: 'pass_used' };
  if (pass.status === 'expired') return { ok: false, code: 'pass_expired' };

  const now = new Date();
  if (pass.validUntil < now || pass.validFrom > now) return { ok: false, code: 'not_valid_now' };

  if (action === 'entry') {
    const timezone = await loadTimezone(pass.communityId);
    const denial = await evaluateEntryAccess(pass, now, timezone);
    if (denial) return { ok: false, code: denial };
  }

  const nextStatus: PassStatus =
    action === 'entry'
      ? pass.type === 'entry_only'
        ? 'used'
        : pass.status
      : pass.type === 'entry_only' ||
          (pass.recurrence === 'once' && pass.exitCount + 1 >= pass.maxUses)
        ? 'used'
        : 'active';
  let bitacoraEntryId: string | null = null;

  await db.transaction(async (tx) => {
    await tx
      .update(accessPasses)
      .set({
        presenceState: action === 'entry' ? 'inside' : 'outside',
        ...(action === 'entry'
          ? { entryAt: now, entryCount: sql`${accessPasses.entryCount} + 1` }
          : { exitAt: now, exitCount: sql`${accessPasses.exitCount} + 1` }),
        status: nextStatus,
        // La persona no abrió el enlace: la autorización se captura en la
        // portería, con el guardia delante. Si ya había aceptado por el enlace,
        // esa aceptación manda y no se reescribe.
        ...(pass.consentAcceptedAt == null
          ? {
              consentAcceptedAt: now,
              consentPolicyVersion: PRIVACY_POLICY_VERSION,
              consentMode: 'at_gate',
            }
          : {}),
        updatedAt: now,
      })
      .where(eq(accessPasses.id, pass.id));

    const destination = await resolveDestinationById(pass.locationUnitId);
    const entry = await insertBitacoraEntry(tx, {
      communityId: context.communityId,
      accessPointId: context.accessPointId,
      accessPointName: context.accessPointName,
      destinationLocationUnitId: pass.locationUnitId,
      destinationPath: destination?.path ?? (await buildLocationPath(pass.locationUnitId)) ?? '',
      authorizedByPersonId: pass.authorizedByPersonId,
      shiftId: context.shiftId,
      type: action === 'entry' ? 'pass_entry' : 'pass_exit',
      source: 'manual_identity',
      authorPersonId: personId,
      authorAccountId: requester.accountId ?? null,
      passId: pass.id,
      passScanId: null,
      summary:
        action === 'entry'
          ? `Ingreso por documento de ${pass.visitorFirstName} ${pass.visitorLastName}`
          : `Salida por documento de ${pass.visitorFirstName} ${pass.visitorLastName}`,
      details: {
        action,
        identityCheck: true,
        visitor: {
          firstName: pass.visitorFirstName,
          lastName: pass.visitorLastName,
          document: pass.visitorDocument,
        },
        companions: pass.companions,
        destinationName: destination?.name ?? null,
        destinationKind: destination?.kind ?? null,
        locationPath: destination?.path ?? null,
        rule: describeSchedule(pass),
      },
    });
    bitacoraEntryId = entry.id;
  });

  if (pass.createdByPersonId) {
    publishPassEvent({ personId: pass.createdByPersonId, passId: pass.id, status: nextStatus });
  }

  return { ok: true, data: { passId: pass.id, status: nextStatus, bitacoraEntryId } };
}

/** Records a refused entry without touching the pass, so the attempt is audited. */
export async function denyIdentityEntry(
  requester: PassRequester,
  passId: string,
  reason: string,
): Promise<PassResult<{ bitacoraEntryId: string | null }>> {
  const personId = await resolvePersonId(requester);
  if (!personId) return { ok: false, code: 'forbidden' };

  const context = await loadOpenShiftContext(personId);
  if (!context) return { ok: false, code: 'no_active_shift' };

  const [pass] = await db.select().from(accessPasses).where(eq(accessPasses.id, passId)).limit(1);
  if (!pass) return { ok: false, code: 'not_found' };

  const destination = await resolveDestinationById(pass.locationUnitId);
  const entry = await insertBitacoraEntry(db, {
    communityId: context.communityId,
    accessPointId: context.accessPointId,
    accessPointName: context.accessPointName,
    destinationLocationUnitId: pass.locationUnitId,
    destinationPath: destination?.path ?? (await buildLocationPath(pass.locationUnitId)) ?? '',
    authorizedByPersonId: pass.authorizedByPersonId,
    shiftId: context.shiftId,
    type: 'pass_rejected',
    source: 'manual_identity',
    authorPersonId: personId,
    authorAccountId: requester.accountId ?? null,
    passId: pass.id,
    summary: `Acceso denegado a ${pass.visitorFirstName} ${pass.visitorLastName}`,
    details: {
      action: 'entry',
      identityCheck: true,
      reason,
      visitor: {
        firstName: pass.visitorFirstName,
        lastName: pass.visitorLastName,
        document: pass.visitorDocument,
      },
      companions: pass.companions,
      destinationName: destination?.name ?? null,
      destinationKind: destination?.kind ?? null,
      rule: describeSchedule(pass),
    },
  });

  return { ok: true, data: { bitacoraEntryId: entry.id } };
}
