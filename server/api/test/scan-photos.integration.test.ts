import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';

process.env.OUTBOX_WORKER_ENABLED = 'false';

import { createDb } from '@porteria/database';
import {
  accessPasses,
  accounts,
  communities,
  events,
  locationStructures,
  locationUnits,
  memberships,
  organizations,
  passScans,
  people,
  scanPhotos,
} from '@porteria/database/schema';
import { purgeScanPhotos } from '../src/services/scan-photo.service.js';

const db = createDb();

let app: FastifyInstance;
let organizationId: string;
let communityId: string;
let structureId: string;
let unitId: string;
let passId: string;
let scanId: string;
let guardToken: string;
let guardPersonId: string;
let adminToken: string;
let outsiderToken: string;
let adminPersonId: string;
let outsiderPersonId: string;

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const biggerJpeg = Buffer.concat([jpeg, Buffer.alloc(64, 1)]);

function multipart(boundary: string, buffer: Buffer, contentType = 'image/jpeg') {
  return Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="photo.jpg"\r\nContent-Type: ${contentType}\r\n\r\n`,
    ),
    buffer,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
}

async function upload(
  token: string,
  kind: 'person' | 'vehicle' | 'extra',
  buffer: Buffer,
  contentType = 'image/jpeg',
) {
  const boundary = `----pv${randomUUID().replace(/-/g, '')}`;
  return app.inject({
    method: 'POST',
    url: `/api/access/scans/${scanId}/photos?kind=${kind}`,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': `multipart/form-data; boundary=${boundary}`,
    },
    payload: multipart(boundary, buffer, contentType),
  });
}

function tokenFor(input: {
  personId: string;
  accountId: string;
  membershipId: string;
  role: string;
  communityId: string | null;
  orgId: string;
}) {
  return app.jwt.sign({
    email: `${input.role}-${input.personId}@test.local`,
    orgId: input.orgId,
    unitId: null,
    isPlatformAdmin: false,
    sub: input.accountId,
    accountId: input.accountId,
    personId: input.personId,
    membershipId: input.membershipId,
    role: input.role,
    communityId: input.communityId,
  });
}

describe('scan photo evidence integration', () => {
  before(async () => {
    const suffix = randomUUID().slice(0, 8);

    const [organization] = await db
      .insert(organizations)
      .values({ name: `Photo Org ${suffix}`, slug: `photo-org-${suffix}` })
      .returning();
    organizationId = organization.id;

    const [community] = await db
      .insert(communities)
      .values({
        organizationId,
        name: `Photo Community ${suffix}`,
        slug: `photo-community-${suffix}`,
        address: 'Calle Foto 1',
        timezone: 'UTC',
      })
      .returning();
    communityId = community.id;

    const [structure] = await db
      .insert(locationStructures)
      .values({
        communityId,
        name: 'Estructura',
        levelCount: 3,
        level1Name: 'Torre',
        level2Name: 'Piso',
        level3Name: 'Apto',
      })
      .returning();
    structureId = structure.id;

    const [root] = await db
      .insert(locationUnits)
      .values({
        communityId,
        structureId,
        name: 'Torre 1',
        levelPosition: 1,
        branchLevelCount: 3,
        status: 'active',
      })
      .returning();
    const [floor] = await db
      .insert(locationUnits)
      .values({
        communityId,
        structureId,
        parentId: root.id,
        name: 'Piso 1',
        levelPosition: 2,
        branchLevelCount: 3,
        status: 'active',
      })
      .returning();
    const [unit] = await db
      .insert(locationUnits)
      .values({
        communityId,
        structureId,
        parentId: floor.id,
        name: 'Apto 101',
        levelPosition: 3,
        branchLevelCount: 3,
        status: 'active',
      })
      .returning();
    unitId = unit.id;

    const makePerson = async (role: string) => {
      const [person] = await db
        .insert(people)
        .values({ firstName: role, lastName: 'Photo', status: 'active' })
        .returning();
      const [account] = await db
        .insert(accounts)
        .values({
          personId: person.id,
          email: `${role}-photo-${suffix}@test.local`,
          passwordHash: 'x',
        })
        .returning();
      return { person, account };
    };

    const guard = await makePerson('guard');
    const admin = await makePerson('admin');
    const outsider = await makePerson('outsider');

    const [guardMembership] = await db
      .insert(memberships)
      .values({
        personId: guard.person.id,
        organizationId,
        communityId,
        role: 'guard',
        status: 'active',
      })
      .returning();
    const [adminMembership] = await db
      .insert(memberships)
      .values({
        personId: admin.person.id,
        organizationId,
        communityId,
        role: 'community_admin',
        status: 'active',
      })
      .returning();
    const [outsiderMembership] = await db
      .insert(memberships)
      .values({
        personId: outsider.person.id,
        organizationId,
        communityId: null,
        role: 'community_admin',
        status: 'active',
      })
      .returning();

    guardPersonId = guard.person.id;
    adminPersonId = admin.person.id;
    outsiderPersonId = outsider.person.id;

    const { buildApp } = await import('../src/index.js');
    app = (await buildApp()).app;

    guardToken = tokenFor({
      personId: guard.person.id,
      accountId: guard.account.id,
      membershipId: guardMembership.id,
      role: 'guard',
      communityId,
      orgId: organizationId,
    });
    adminToken = tokenFor({
      personId: admin.person.id,
      accountId: admin.account.id,
      membershipId: adminMembership.id,
      role: 'community_admin',
      communityId,
      orgId: organizationId,
    });
    outsiderToken = tokenFor({
      personId: outsider.person.id,
      accountId: outsider.account.id,
      membershipId: outsiderMembership.id,
      role: 'community_admin',
      communityId: null,
      orgId: organizationId,
    });

    const [pass] = await db
      .insert(accessPasses)
      .values({
        communityId,
        locationUnitId: unitId,
        structureId,
        createdByPersonId: adminPersonId,
        authorizedByPersonId: adminPersonId,
        visitorFirstName: 'Visita',
        visitorLastName: 'Prueba',
        visitorDocument: '1234567890',
        type: 'entry_only',
        validFrom: new Date(Date.now() - 60_000),
        validUntil: new Date(Date.now() + 3_600_000),
        linkTokenHash: randomUUID().replace(/-/g, '').padEnd(64, '0'),
        linkExpiresAt: new Date(Date.now() + 3_600_000),
      })
      .returning();
    passId = pass.id;

    const [scan] = await db
      .insert(passScans)
      .values({
        passId,
        guardPersonId,
        shiftId: null,
        communityId,
        locationUnitId: unitId,
        structureId,
        visitorFirstName: 'Visita',
        visitorLastName: 'Prueba',
        visitorDocument: '1234567890',
        action: 'entry',
        tokenJti: randomUUID(),
        status: 'pending',
        scannedAt: new Date(),
      })
      .returning();
    scanId = scan.id;
  });

  after(async () => {
    await db.delete(scanPhotos).where(eq(scanPhotos.scanId, scanId));
    await db.delete(passScans).where(eq(passScans.id, scanId));
    await db.delete(accessPasses).where(eq(accessPasses.communityId, communityId));
    await db.delete(locationUnits).where(eq(locationUnits.communityId, communityId));
    await db.delete(locationStructures).where(eq(locationStructures.communityId, communityId));
    await db.delete(memberships).where(eq(memberships.organizationId, organizationId));
    await db.delete(events).where(eq(events.organizationId, organizationId));
    await db.delete(communities).where(eq(communities.id, communityId));
    await db.delete(people).where(eq(people.id, guardPersonId));
    await db.delete(people).where(eq(people.id, adminPersonId));
    await db.delete(people).where(eq(people.id, outsiderPersonId));
    await db.delete(organizations).where(eq(organizations.id, organizationId));
    await app.close();
  });

  it('uploads the person photo and serves it back', async () => {
    const uploaded = await upload(guardToken, 'person', jpeg);
    assert.equal(uploaded.statusCode, 201, uploaded.body);

    const list = await app.inject({
      method: 'GET',
      url: `/api/access/scans/${scanId}/photos`,
      headers: { authorization: `Bearer ${guardToken}` },
    });
    assert.equal(list.statusCode, 200, list.body);
    const body = JSON.parse(list.body) as { items: Array<{ id: string; kind: string }> };
    assert.equal(body.items.length, 1);
    assert.equal(body.items[0].kind, 'person');

    const content = await app.inject({
      method: 'GET',
      url: `/api/scan-photos/${body.items[0].id}/content`,
      headers: { authorization: `Bearer ${guardToken}` },
    });
    assert.equal(content.statusCode, 200, content.body);
    assert.equal(content.headers['content-type'], 'image/jpeg');
    assert.equal(content.rawPayload.length, jpeg.length);
  });

  it('replaces the photo instead of duplicating it', async () => {
    await upload(guardToken, 'person', biggerJpeg);
    const rows = await db.select().from(scanPhotos).where(eq(scanPhotos.scanId, scanId));
    const person = rows.filter((row) => row.kind === 'person');
    assert.equal(person.length, 1);
    assert.equal(person[0].sizeBytes, biggerJpeg.length);
  });

  it('accepts the photo as base64 JSON', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `/api/access/scans/${scanId}/photos`,
      headers: {
        authorization: `Bearer ${guardToken}`,
        'content-type': 'application/json',
      },
      payload: { image: jpeg.toString('base64'), kind: 'vehicle' },
    });
    assert.equal(response.statusCode, 201, response.body);

    const rows = await db.select().from(scanPhotos).where(eq(scanPhotos.scanId, scanId));
    assert.equal(
      rows.some((row) => row.kind === 'vehicle'),
      true,
    );
  });

  it('appends extra photos up to three and then stops', async () => {
    for (let index = 0; index < 3; index += 1) {
      const response = await upload(guardToken, 'extra', jpeg);
      assert.equal(response.statusCode, 201, response.body);
    }

    const overflow = await upload(guardToken, 'extra', jpeg);
    assert.equal(overflow.statusCode, 409, overflow.body);
    assert.equal(JSON.parse(overflow.body).code, 'extra_photos_limit');

    const rows = await db.select().from(scanPhotos).where(eq(scanPhotos.scanId, scanId));
    const extras = rows.filter((row) => row.kind === 'extra');
    assert.equal(extras.length, 3);
    // Cada foto extra es su propio objeto: ninguna pisa a la anterior.
    assert.equal(new Set(extras.map((row) => row.storageKey)).size, 3);
  });

  it('rejects a file that is not an image', async () => {
    const response = await upload(guardToken, 'vehicle', Buffer.from('not-an-image'), 'text/plain');
    assert.equal(response.statusCode, 400, response.body);
    assert.equal(JSON.parse(response.body).code, 'unsupported_type');
  });

  it('rejects an oversized file', async () => {
    const huge = Buffer.concat([jpeg, Buffer.alloc(1_200_000, 2)]);
    const response = await upload(guardToken, 'vehicle', huge);
    assert.equal(response.statusCode, 400, response.body);
    assert.equal(JSON.parse(response.body).code, 'too_large');
  });

  it('only the guard who scanned can upload', async () => {
    const response = await upload(adminToken, 'vehicle', jpeg);
    assert.equal(response.statusCode, 403, response.body);
  });

  it('lets the community admin read and blocks outsiders', async () => {
    const list = await app.inject({
      method: 'GET',
      url: `/api/access/scans/${scanId}/photos`,
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(list.statusCode, 200, list.body);

    const [photo] = await db.select().from(scanPhotos).where(eq(scanPhotos.scanId, scanId));
    const outsider = await app.inject({
      method: 'GET',
      url: `/api/scan-photos/${photo.id}/content`,
      headers: { authorization: `Bearer ${outsiderToken}` },
    });
    assert.equal(outsider.statusCode, 404, outsider.body);
  });

  it('rejects new photos when the community disabled evidence', async () => {
    await db
      .update(communities)
      .set({ evidenceMode: 'off' })
      .where(eq(communities.id, communityId));
    const response = await upload(guardToken, 'vehicle', jpeg);
    assert.equal(response.statusCode, 409, response.body);
    assert.equal(JSON.parse(response.body).code, 'evidence_disabled');
    await db
      .update(communities)
      .set({ evidenceMode: 'suggested' })
      .where(eq(communities.id, communityId));
  });

  it('purges old photos', async () => {
    await db
      .update(scanPhotos)
      .set({ createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000) })
      .where(eq(scanPhotos.scanId, scanId));

    const purged = await purgeScanPhotos(30);
    assert.equal(purged >= 1, true);
    const rows = await db.select().from(scanPhotos).where(eq(scanPhotos.scanId, scanId));
    assert.equal(rows.length, 0);
  });
});
