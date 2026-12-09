import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { createDb } from '@porteria/database';
import {
  accessPoints,
  accounts,
  communities,
  guardProfiles,
  guardShiftSegments,
  guardShifts,
  memberships,
  people,
} from '@porteria/database/schema';
import type {
  GuardDetail,
  GuardProfile,
  GuardRosterItem,
  GuardRosterResponse,
  GuardShiftHistoryItem,
  UpdateGuardProfileDto,
} from '@porteria/shared';
import { insertEvent } from './events.service.js';

const db = createDb();

export interface GuardOperationsRequester {
  sub: string;
  personId?: string | null;
  accountId?: string | null;
  role: string;
  orgId: string;
  communityId: string | null;
  membershipId?: string;
  isPlatformAdmin: boolean;
}

export type GuardOperationsResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: 'not_found' | 'forbidden' | 'invalid' };

async function communityOf(communityId: string) {
  const [row] = await db
    .select({ id: communities.id, organizationId: communities.organizationId, timezone: communities.timezone })
    .from(communities)
    .where(eq(communities.id, communityId))
    .limit(1);
  return row ?? null;
}

async function canManageCommunity(
  requester: GuardOperationsRequester,
  communityId: string,
): Promise<boolean> {
  if (requester.isPlatformAdmin) return true;
  if (requester.role === 'community_admin') return requester.communityId === communityId;
  if (requester.role === 'org_admin') {
    const community = await communityOf(communityId);
    return Boolean(community && community.organizationId === requester.orgId);
  }
  return false;
}

function localDate(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(date);
}

function personName(firstName: string, lastName: string): string {
  return [firstName, lastName].filter(Boolean).join(' ').trim();
}

function profileDto(
  person: {
    id: string;
    firstName: string;
    lastName: string;
    documentType: string | null;
    documentNumber: string | null;
    phone: string | null;
  },
  email: string | null,
  profile: typeof guardProfiles.$inferSelect | null,
): GuardProfile {
  return {
    personId: person.id,
    firstName: person.firstName,
    lastName: person.lastName,
    documentType: person.documentType,
    documentNumber: person.documentNumber,
    phone: person.phone,
    email,
    bloodType: profile?.bloodType ?? null,
    supervisorName: profile?.supervisorName ?? null,
    supervisorPhone: profile?.supervisorPhone ?? null,
    emergencyContactName: profile?.emergencyContactName ?? null,
    emergencyContactPhone: profile?.emergencyContactPhone ?? null,
    updatedAt: profile?.updatedAt ? profile.updatedAt.toISOString() : null,
  };
}

async function shiftsForPerson(
  personId: string,
  timezone: string,
  date: string,
): Promise<GuardShiftHistoryItem[]> {
  const rows = await db
    .select({
      shift: guardShifts,
      segment: guardShiftSegments,
      accessPointName: accessPoints.name,
    })
    .from(guardShifts)
    .leftJoin(guardShiftSegments, eq(guardShiftSegments.shiftId, guardShifts.id))
    .leftJoin(accessPoints, eq(guardShiftSegments.accessPointId, accessPoints.id))
    .where(
      and(
        eq(guardShifts.guardPersonId, personId),
        or(
          eq(guardShifts.status, 'open'),
          sql`(${guardShifts.startedAt} AT TIME ZONE ${timezone})::date = ${date}::date`,
        ),
      ),
    )
    .orderBy(desc(guardShifts.startedAt), desc(guardShiftSegments.startedAt));

  const byShift = new Map<string, { shift: typeof guardShifts.$inferSelect; segments: Array<{ segment: typeof guardShiftSegments.$inferSelect; accessPointName: string | null }> }>();
  for (const row of rows) {
    const entry = byShift.get(row.shift.id) ?? { shift: row.shift, segments: [] };
    if (row.segment) entry.segments.push({ segment: row.segment, accessPointName: row.accessPointName });
    byShift.set(row.shift.id, entry);
  }

  return [...byShift.values()].map(({ shift, segments }) => {
    const latest = segments[0] ?? null;
    return {
      id: shift.id,
      communityId: shift.communityId,
      guardPersonId: shift.guardPersonId,
      guardAccountId: shift.guardAccountId,
      status: shift.status,
      startedAt: shift.startedAt,
      endedAt: shift.endedAt,
      endedByPersonId: shift.endedByPersonId,
      closedReason: shift.closedReason,
      createdAt: shift.createdAt,
      updatedAt: shift.updatedAt,
      accessPointName: latest?.accessPointName ?? null,
      durationSeconds: Math.max(
        0,
        Math.floor(((shift.endedAt ?? new Date()).getTime() - shift.startedAt.getTime()) / 1000),
      ),
      segments: segments.map((item) => ({
        ...item.segment,
        accessPointName: item.accessPointName ?? '',
      })),
    };
  });
}

/** Roster del día: solo guardias asignados al acceso. */
export async function listGuardRoster(input: {
  requester: GuardOperationsRequester;
  communityId: string;
  accessPointId: string;
  date?: string;
}): Promise<GuardOperationsResult<GuardRosterResponse>> {
  if (!(await canManageCommunity(input.requester, input.communityId))) {
    return { ok: false, code: 'forbidden' };
  }
  const community = await communityOf(input.communityId);
  if (!community) return { ok: false, code: 'not_found' };

  const [accessPoint] = await db
    .select({ id: accessPoints.id, name: accessPoints.name, communityId: accessPoints.communityId })
    .from(accessPoints)
    .where(eq(accessPoints.id, input.accessPointId))
    .limit(1);
  if (!accessPoint || accessPoint.communityId !== input.communityId) {
    return { ok: false, code: 'not_found' };
  }

  const date = input.date ?? localDate(new Date(), community.timezone);

  const assigned = await db
    .select({
      personId: memberships.personId,
      firstName: people.firstName,
      lastName: people.lastName,
      documentNumber: people.documentNumber,
      phone: people.phone,
      email: accounts.email,
    })
    .from(memberships)
    .innerJoin(people, eq(people.id, memberships.personId))
    .leftJoin(accounts, eq(accounts.personId, people.id))
    .where(
      and(
        eq(memberships.communityId, input.communityId),
        eq(memberships.defaultAccessPointId, input.accessPointId),
        eq(memberships.role, 'guard'),
        eq(memberships.status, 'active'),
      ),
    );

  const personIds = assigned.map((row) => row.personId);
  const shiftsByPerson = new Map<string, GuardShiftHistoryItem[]>();
  if (personIds.length > 0) {
    const rows = await db
      .select({
        shift: guardShifts,
        segment: guardShiftSegments,
        accessPointName: accessPoints.name,
      })
      .from(guardShifts)
      .leftJoin(guardShiftSegments, eq(guardShiftSegments.shiftId, guardShifts.id))
      .leftJoin(accessPoints, eq(guardShiftSegments.accessPointId, accessPoints.id))
      .where(
        and(
          inArray(guardShifts.guardPersonId, personIds),
          or(
            eq(guardShifts.status, 'open'),
            sql`(${guardShifts.startedAt} AT TIME ZONE ${community.timezone})::date = ${date}::date`,
          ),
        ),
      )
      .orderBy(desc(guardShifts.startedAt), desc(guardShiftSegments.startedAt));

    const grouped = new Map<
      string,
      { shift: typeof guardShifts.$inferSelect; segments: Array<{ segment: typeof guardShiftSegments.$inferSelect; accessPointName: string | null }> }
    >();
    for (const row of rows) {
      const entry = grouped.get(row.shift.id) ?? { shift: row.shift, segments: [] };
      if (row.segment) entry.segments.push({ segment: row.segment, accessPointName: row.accessPointName });
      grouped.set(row.shift.id, entry);
    }
    for (const { shift, segments } of grouped.values()) {
      const latest = segments[0] ?? null;
      const item: GuardShiftHistoryItem = {
        id: shift.id,
        communityId: shift.communityId,
        guardPersonId: shift.guardPersonId,
        guardAccountId: shift.guardAccountId,
        status: shift.status,
        startedAt: shift.startedAt,
        endedAt: shift.endedAt,
        endedByPersonId: shift.endedByPersonId,
        closedReason: shift.closedReason,
        createdAt: shift.createdAt,
        updatedAt: shift.updatedAt,
        accessPointName: latest?.accessPointName ?? null,
        durationSeconds: Math.max(
          0,
          Math.floor(((shift.endedAt ?? new Date()).getTime() - shift.startedAt.getTime()) / 1000),
        ),
        segments: segments.map((item) => ({
          ...item.segment,
          accessPointName: item.accessPointName ?? '',
        })),
      };
      const list = shiftsByPerson.get(shift.guardPersonId) ?? [];
      list.push(item);
      shiftsByPerson.set(shift.guardPersonId, list);
    }
  }

  const items: GuardRosterItem[] = assigned.map((row) => {
    const shifts = shiftsByPerson.get(row.personId) ?? [];
    const openShift = shifts.find((shift) => shift.status === 'open');
    const openSegment = (openShift?.segments ?? []).find((segment) => !segment.endedAt) ?? null;
    const closedToday = shifts.find(
      (shift) =>
        shift.endedAt &&
        (shift.segments ?? []).some((segment) => segment.accessPointId === input.accessPointId),
    );

    let atThisAccess = false;
    let otherAccessName: string | null = null;
    let startedAt: string | null = null;
    let endedAt: string | null = null;

    if (openShift && openSegment) {
      atThisAccess = openSegment.accessPointId === input.accessPointId;
      otherAccessName = atThisAccess ? null : (openSegment.accessPointName ?? null);
      startedAt = openSegment.startedAt.toISOString();
    } else if (closedToday) {
      startedAt = closedToday.startedAt.toISOString();
      endedAt = closedToday.endedAt ? closedToday.endedAt.toISOString() : null;
    }

    return {
      personId: row.personId,
      personName: personName(row.firstName, row.lastName),
      documentNumber: row.documentNumber,
      phone: row.phone,
      email: row.email,
      assigned: true,
      onShift: Boolean(openShift),
      atThisAccess,
      startedAt,
      endedAt,
      shiftId: openShift?.id ?? closedToday?.id ?? null,
      otherAccessName,
    };
  });

  items.sort((a, b) => {
    const aActive = a.atThisAccess;
    const bActive = b.atThisAccess;
    if (aActive !== bActive) return aActive ? -1 : 1;
    if (aActive && bActive) {
      return (b.startedAt ?? '').localeCompare(a.startedAt ?? '');
    }
    return a.personName.localeCompare(b.personName);
  });

  return {
    ok: true,
    data: {
      accessPointId: accessPoint.id,
      accessPointName: accessPoint.name,
      date,
      items,
    },
  };
}

/** Detalle del guardia con perfil y turnos del día. */
export async function getGuardDetail(input: {
  requester: GuardOperationsRequester;
  communityId: string;
  personId: string;
}): Promise<GuardOperationsResult<GuardDetail>> {
  const community = await communityOf(input.communityId);
  if (!community) return { ok: false, code: 'not_found' };

  const isSelfGuard =
    Boolean(input.requester.personId) &&
    input.requester.personId === input.personId &&
    input.requester.role === 'guard';
  const isAdmin = await canManageCommunity(input.requester, input.communityId);
  if (!isSelfGuard && !isAdmin) return { ok: false, code: 'forbidden' };

  const [membership] = await db
    .select({
      defaultAccessPointId: memberships.defaultAccessPointId,
      accessPointName: accessPoints.name,
    })
    .from(memberships)
    .leftJoin(accessPoints, eq(accessPoints.id, memberships.defaultAccessPointId))
    .where(
      and(
        eq(memberships.personId, input.personId),
        eq(memberships.communityId, input.communityId),
        eq(memberships.role, 'guard'),
        eq(memberships.status, 'active'),
      ),
    )
    .limit(1);
  if (!membership) return { ok: false, code: 'not_found' };

  const [person] = await db
    .select({
      id: people.id,
      firstName: people.firstName,
      lastName: people.lastName,
      documentType: people.documentType,
      documentNumber: people.documentNumber,
      phone: people.phone,
      email: accounts.email,
      profile: guardProfiles,
    })
    .from(people)
    .leftJoin(accounts, eq(accounts.personId, people.id))
    .leftJoin(guardProfiles, eq(guardProfiles.personId, people.id))
    .where(eq(people.id, input.personId))
    .limit(1);
  if (!person) return { ok: false, code: 'not_found' };

  const shiftsToday = await shiftsForPerson(
    input.personId,
    community.timezone,
    localDate(new Date(), community.timezone),
  );

  return {
    ok: true,
    data: {
      profile: profileDto(person, person.email, person.profile),
      assignedAccessPointId: membership.defaultAccessPointId ?? null,
      assignedAccessPointName: membership.accessPointName ?? null,
      shiftsToday,
    },
  };
}

/** Edita el perfil del guardia (el propio guardia o un administrador). */
export async function updateGuardProfile(input: {
  requester: GuardOperationsRequester;
  communityId: string;
  personId: string;
  data: UpdateGuardProfileDto;
}): Promise<GuardOperationsResult<GuardProfile>> {
  const community = await communityOf(input.communityId);
  if (!community) return { ok: false, code: 'not_found' };

  const isSelfGuard =
    Boolean(input.requester.personId) &&
    input.requester.personId === input.personId &&
    input.requester.role === 'guard';
  const isAdmin = await canManageCommunity(input.requester, input.communityId);
  if (!isSelfGuard && !isAdmin) return { ok: false, code: 'forbidden' };

  const [targetMembership] = await db
    .select({ id: memberships.id })
    .from(memberships)
    .where(
      and(
        eq(memberships.personId, input.personId),
        eq(memberships.communityId, input.communityId),
        eq(memberships.role, 'guard'),
        eq(memberships.status, 'active'),
      ),
    )
    .limit(1);
  if (!targetMembership) return { ok: false, code: 'not_found' };

  const [person] = await db
    .select({
      id: people.id,
      firstName: people.firstName,
      lastName: people.lastName,
      documentType: people.documentType,
      documentNumber: people.documentNumber,
      phone: people.phone,
      email: accounts.email,
    })
    .from(people)
    .leftJoin(accounts, eq(accounts.personId, people.id))
    .where(eq(people.id, input.personId))
    .limit(1);
  if (!person) return { ok: false, code: 'not_found' };

  // El PATCH es parcial: un campo que no llega conserva lo que ya estaba. Antes
  // se escribía `?? null` para todos, así que mandar solo el nombre borraba el
  // RH y los contactos de emergencia.
  const [currentProfile] = await db
    .select()
    .from(guardProfiles)
    .where(eq(guardProfiles.personId, input.personId))
    .limit(1);

  const incomingProfile = {
    bloodType: input.data.bloodType,
    supervisorName: input.data.supervisorName,
    supervisorPhone: input.data.supervisorPhone,
    emergencyContactName: input.data.emergencyContactName,
    emergencyContactPhone: input.data.emergencyContactPhone,
  };
  const profileTouched = Object.values(incomingProfile).some((value) => value !== undefined);

  if (profileTouched) {
    const profileValues = {
      bloodType:
        incomingProfile.bloodType !== undefined
          ? incomingProfile.bloodType
          : (currentProfile?.bloodType ?? null),
      supervisorName:
        incomingProfile.supervisorName !== undefined
          ? incomingProfile.supervisorName
          : (currentProfile?.supervisorName ?? null),
      supervisorPhone:
        incomingProfile.supervisorPhone !== undefined
          ? incomingProfile.supervisorPhone
          : (currentProfile?.supervisorPhone ?? null),
      emergencyContactName:
        incomingProfile.emergencyContactName !== undefined
          ? incomingProfile.emergencyContactName
          : (currentProfile?.emergencyContactName ?? null),
      emergencyContactPhone:
        incomingProfile.emergencyContactPhone !== undefined
          ? incomingProfile.emergencyContactPhone
          : (currentProfile?.emergencyContactPhone ?? null),
    };

    await db
      .insert(guardProfiles)
      .values({
        personId: input.personId,
        ...profileValues,
        updatedByPersonId: input.requester.personId ?? null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: guardProfiles.personId,
        set: {
          ...profileValues,
          updatedByPersonId: input.requester.personId ?? null,
          updatedAt: new Date(),
        },
      });
  }

  // Nombre, apellido y teléfono son de `people`: la sesión los lee de ahí.
  const personValues = {
    ...(input.data.firstName !== undefined ? { firstName: input.data.firstName } : {}),
    ...(input.data.lastName !== undefined ? { lastName: input.data.lastName } : {}),
    ...(input.data.phone !== undefined ? { phone: input.data.phone || null } : {}),
  };
  if (Object.keys(personValues).length > 0) {
    await db
      .update(people)
      .set({ ...personValues, updatedAt: new Date() })
      .where(eq(people.id, input.personId));
  }

  await insertEvent({
    eventType: 'guard_profile.updated',
    actorPersonId: input.requester.personId ?? null,
    actorRole: input.requester.role,
    organizationId: community.organizationId,
    communityId: input.communityId,
    metadata: { personId: input.personId, fields: Object.keys(input.data) },
  });

  // Se relee la persona para que la respuesta traiga el nombre recién guardado.
  const [updatedPerson] = await db
    .select({
      id: people.id,
      firstName: people.firstName,
      lastName: people.lastName,
      documentType: people.documentType,
      documentNumber: people.documentNumber,
      phone: people.phone,
      email: accounts.email,
    })
    .from(people)
    .leftJoin(accounts, eq(accounts.personId, people.id))
    .where(eq(people.id, input.personId))
    .limit(1);

  const [profile] = await db
    .select()
    .from(guardProfiles)
    .where(eq(guardProfiles.personId, input.personId))
    .limit(1);

  return {
    ok: true,
    data: profileDto(updatedPerson ?? person, (updatedPerson ?? person).email, profile ?? null),
  };
}
