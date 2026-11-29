import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { eq, inArray } from 'drizzle-orm';

process.env.OUTBOX_WORKER_ENABLED = 'false';

import { createDb } from '@porteria/database';
import {
  accessPoints,
  accounts,
  bitacoraComments,
  bitacoraEntries,
  communities,
  locationStructures,
  locationUnits,
  memberships,
  organizations,
  people,
} from '@porteria/database/schema';
import { insertBitacoraEntry, listBitacora } from '../src/services/bitacora.service.js';
import type { BitacoraRequester } from '../src/services/bitacora.service.js';

const db = createDb();

let organizationId: string;
let communityId: string;
let accessPointId: string;
let authorizerPersonId: string;
let adminPersonId: string;
let requester: BitacoraRequester;
const entryIds: string[] = [];

function adminRequester(personId: string, accountId: string, membershipId: string): BitacoraRequester {
  return {
    sub: accountId,
    personId,
    accountId,
    role: 'community_admin',
    orgId: organizationId,
    communityId,
    membershipId,
    isPlatformAdmin: false,
  };
}

async function list() {
  const result = await listBitacora(requester, { communityId, page: 1, pageSize: 50 });
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error('list failed');
  return result.data.items;
}

describe('bitacora authorizer context and counters', () => {
  before(async () => {
    const suffix = randomUUID().slice(0, 8);

    const [organization] = await db
      .insert(organizations)
      .values({ name: `Context Org ${suffix}`, slug: `context-org-${suffix}` })
      .returning();
    organizationId = organization.id;

    const [community] = await db
      .insert(communities)
      .values({
        organizationId,
        name: `Context Community ${suffix}`,
        slug: `context-community-${suffix}`,
        address: 'Calle Contexto 1',
        timezone: 'UTC',
      })
      .returning();
    communityId = community.id;

    const [accessPoint] = await db
      .insert(accessPoints)
      .values({ communityId, name: 'Portón', type: 'gate' })
      .returning();
    accessPointId = accessPoint.id;

    const [structure] = await db
      .insert(locationStructures)
      .values({
        communityId,
        name: 'Estructura',
        levelCount: 1,
        level1Name: 'Casa',
      })
      .returning();
    const [unit] = await db
      .insert(locationUnits)
      .values({
        communityId,
        structureId: structure.id,
        name: 'Casa 14',
        levelPosition: 1,
        branchLevelCount: 1,
        status: 'active',
      })
      .returning();

    const [authorizer] = await db
      .insert(people)
      .values({
        firstName: 'Ana',
        lastName: 'Gómez',
        documentType: 'CC',
        documentNumber: '1020304050',
        phone: '+57 300 111 2233',
        status: 'active',
      })
      .returning();
    authorizerPersonId = authorizer.id;

    const [authorizerAccount] = await db
      .insert(accounts)
      .values({
        personId: authorizer.id,
        email: `authorizer-${suffix}@test.local`,
        passwordHash: 'x',
      })
      .returning();
    await db.insert(memberships).values({
      personId: authorizer.id,
      organizationId,
      communityId,
      locationUnitId: unit.id,
      role: 'owner',
      status: 'active',
    });

    const [admin] = await db
      .insert(people)
      .values({ firstName: 'Admin', lastName: 'Contexto', status: 'active' })
      .returning();
    adminPersonId = admin.id;
    const [adminAccount] = await db
      .insert(accounts)
      .values({
        personId: admin.id,
        email: `admin-${suffix}@test.local`,
        passwordHash: 'x',
      })
      .returning();
    const [adminMembership] = await db
      .insert(memberships)
      .values({
        personId: admin.id,
        organizationId,
        communityId,
        role: 'community_admin',
        status: 'active',
      })
      .returning();

    requester = adminRequester(admin.id, adminAccount.id, adminMembership.id);
    void authorizerAccount;
  });

  after(async () => {
    if (entryIds.length > 0) {
      await db.delete(bitacoraComments).where(inArray(bitacoraComments.entryId, entryIds));
      await db.delete(bitacoraEntries).where(inArray(bitacoraEntries.id, entryIds));
    }
    await db.delete(locationUnits).where(eq(locationUnits.communityId, communityId));
    await db.delete(locationStructures).where(eq(locationStructures.communityId, communityId));
    await db.delete(accessPoints).where(eq(accessPoints.communityId, communityId));
    await db.delete(memberships).where(eq(memberships.organizationId, organizationId));
    await db.delete(communities).where(eq(communities.id, communityId));
    await db.delete(people).where(eq(people.id, authorizerPersonId));
    await db.delete(people).where(eq(people.id, adminPersonId));
    await db.delete(organizations).where(eq(organizations.id, organizationId));
  });

  it('stores and returns the authorizer unit, document and phone', async () => {
    const entry = await insertBitacoraEntry(db, {
      communityId,
      accessPointId,
      accessPointName: 'Portón',
      type: 'pass_entry',
      source: 'app',
      authorizedByPersonId: authorizerPersonId,
      authorizedByName: 'Ana Gómez',
      summary: 'Ingreso autorizado',
      details: { note: 'Llegó con equipaje' },
    });
    entryIds.push(entry.id);

    assert.match(entry.authorizedByUnitPath ?? '', /Casa 14/);
    assert.equal(entry.authorizedByDocument, '1020304050');
    assert.equal(entry.authorizedByPhone, '+57 300 111 2233');

    const item = (await list()).find((row) => row.id === entry.id);
    assert.ok(item);
    assert.match(item.authorizedByUnitPath ?? '', /Casa 14/);
    assert.equal(item.authorizedByDocument, '1020304050');
    assert.equal(item.authorizedByPhone, '+57 300 111 2233');
  });

  it('counts the creation note as a novedad and not a comment', async () => {
    const entry = await insertBitacoraEntry(db, {
      communityId,
      accessPointId,
      accessPointName: 'Portón',
      type: 'pass_entry',
      source: 'app',
      summary: 'Ingreso con novedad',
      details: { note: 'Documento por vencer' },
    });
    entryIds.push(entry.id);

    const [author] = await db
      .insert(people)
      .values({ firstName: 'Autor', lastName: 'Comentario', status: 'active' })
      .returning();
    await db.insert(bitacoraComments).values({
      entryId: entry.id,
      authorPersonId: author.id,
      body: 'Comentario posterior',
    });

    const item = (await list()).find((row) => row.id === entry.id);
    assert.ok(item);
    assert.equal(item.newsCount, 1);
    assert.equal(item.commentCount, 1);
    assert.equal(item.photoCount, 0);

    await db.delete(bitacoraComments).where(eq(bitacoraComments.entryId, entry.id));
    await db.delete(people).where(eq(people.id, author.id));
  });

  it('counts a manual entry as a novedad', async () => {
    const entry = await insertBitacoraEntry(db, {
      communityId,
      accessPointId,
      accessPointName: 'Portón',
      type: 'manual',
      source: 'dashboard',
      summary: 'Novedad manual',
    });
    entryIds.push(entry.id);

    const item = (await list()).find((row) => row.id === entry.id);
    assert.ok(item);
    assert.equal(item.newsCount, 1);
  });

  it('resolves the authorizer context for entries without a snapshot', async () => {
    const [legacy] = await db
      .insert(bitacoraEntries)
      .values({
        communityId,
        accessPointId,
        accessPointName: 'Portón',
        type: 'pass_exit',
        source: 'app',
        authorizedByPersonId: authorizerPersonId,
        authorizedByName: 'Ana Gómez',
        summary: 'Salida anterior',
        details: {},
      })
      .returning();
    entryIds.push(legacy.id);

    const item = (await list()).find((row) => row.id === legacy.id);
    assert.ok(item);
    assert.match(item.authorizedByUnitPath ?? '', /Casa 14/);
    assert.equal(item.authorizedByDocument, '1020304050');
  });
});
