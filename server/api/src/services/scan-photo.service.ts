import { and, asc, eq, inArray, lt, sql } from 'drizzle-orm';
import { createDb } from '@porteria/database';
import { communities, passScans, scanPhotos } from '@porteria/database/schema';
import { putAsset, removeAsset } from './asset-storage.service.js';

const db = createDb();

/** Ventana para adjuntar evidencia a un escaneo recién hecho. */
const ATTACH_WINDOW_MS = 10 * 60 * 1000;

/** Fotos que el guardia puede sumar además de la persona y el vehículo. */
export const EXTRA_PHOTOS_MAX = 3;

export type ScanPhotoKind = 'person' | 'vehicle' | 'extra';

export interface PhotoRequester {
  personId: string;
  accountId: string;
  role: string;
  orgId: string;
  communityId: string | null;
  isPlatformAdmin: boolean;
}

export type PhotoErrorCode =
  | 'scan_not_found'
  | 'not_your_scan'
  | 'no_active_shift'
  | 'scan_too_old'
  | 'scan_rejected'
  | 'evidence_disabled'
  | 'extra_photos_limit'
  | 'unsupported_type'
  | 'too_large'
  | 'photo_not_found'
  | 'storage_failed';

export type PhotoResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: PhotoErrorCode; message: string };

const MIME_BY_MAGIC: Array<{ mime: string; ext: string; matches: (b: Buffer) => boolean }> = [
  {
    mime: 'image/jpeg',
    ext: 'jpg',
    matches: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: 'image/png',
    ext: 'png',
    matches: (b) =>
      b.length > 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    mime: 'image/webp',
    ext: 'webp',
    matches: (b) =>
      b.length > 12 &&
      b.subarray(0, 4).toString('ascii') === 'RIFF' &&
      b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

/** El tipo real manda: el `mimetype` del multipart lo pone el cliente. */
export function detectImage(buffer: Buffer): { mime: string; ext: string } | null {
  const match = MIME_BY_MAGIC.find((candidate) => candidate.matches(buffer));
  return match ? { mime: match.mime, ext: match.ext } : null;
}

function storageKey(
  communityId: string,
  scanId: string,
  kind: ScanPhotoKind,
  ext: string,
  slot = 0,
) {
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  // Persona y vehículo van a una ruta fija (la recaptura sobrescribe); cada foto
  // extra lleva su número de cupo para no pisar la anterior.
  const suffix = kind === 'extra' ? `-extra-${slot + 1}` : '';
  return `scans/${communityId}/${now.getUTCFullYear()}/${month}/${scanId}-${kind}${suffix}.${ext}`;
}

async function communityOf(communityId: string) {
  const [community] = await db
    .select({ organizationId: communities.organizationId, evidenceMode: communities.evidenceMode })
    .from(communities)
    .where(eq(communities.id, communityId))
    .limit(1);
  return community ?? null;
}

function canReadScan(
  requester: PhotoRequester,
  scan: { guardPersonId: string; communityId: string },
  communityOrganizationId: string,
) {
  if (requester.isPlatformAdmin) return true;
  if (requester.role === 'org_admin') return requester.orgId === communityOrganizationId;
  if (requester.role === 'guard') return scan.guardPersonId === requester.personId;
  return requester.communityId === scan.communityId;
}

export async function saveScanPhoto(input: {
  requester: PhotoRequester;
  scanId: string;
  kind: ScanPhotoKind;
  buffer: Buffer;
  maxBytes: number;
}): Promise<PhotoResult<{ id: string; kind: ScanPhotoKind; sizeBytes: number }>> {
  const { requester, scanId, kind, buffer } = input;

  const [scan] = await db.select().from(passScans).where(eq(passScans.id, scanId)).limit(1);
  if (!scan) {
    return { ok: false, code: 'scan_not_found', message: 'Scan not found' };
  }
  // Solo el guardia que hizo el escaneo adjunta su evidencia.
  if (scan.guardPersonId !== requester.personId) {
    return {
      ok: false,
      code: 'not_your_scan',
      message: 'Only the guard who scanned can attach evidence',
    };
  }
  if (scan.status === 'rejected') {
    return { ok: false, code: 'scan_rejected', message: 'The scan was rejected' };
  }
  if (Date.now() - scan.scannedAt.getTime() > ATTACH_WINDOW_MS) {
    return { ok: false, code: 'scan_too_old', message: 'The scan is too old for evidence' };
  }

  const community = await communityOf(scan.communityId);
  if (!community) {
    return { ok: false, code: 'scan_not_found', message: 'Community not found' };
  }
  if (community.evidenceMode === 'off') {
    return { ok: false, code: 'evidence_disabled', message: 'Photo evidence is disabled' };
  }

  if (buffer.byteLength > input.maxBytes) {
    return { ok: false, code: 'too_large', message: 'The image is too large' };
  }
  const detected = detectImage(buffer);
  if (!detected) {
    return { ok: false, code: 'unsupported_type', message: 'Only JPEG, PNG or WEBP images' };
  }

  const isExtra = kind === 'extra';
  let extrasTaken = 0;
  if (isExtra) {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(scanPhotos)
      .where(and(eq(scanPhotos.scanId, scanId), eq(scanPhotos.kind, 'extra')));
    extrasTaken = row?.count ?? 0;
    if (extrasTaken >= EXTRA_PHOTOS_MAX) {
      return {
        ok: false,
        code: 'extra_photos_limit',
        message: `At most ${EXTRA_PHOTOS_MAX} extra photos per scan`,
      };
    }
  }

  const key = storageKey(scan.communityId, scanId, kind, detected.ext, extrasTaken);
  // Persona y vehículo se reemplazan; las fotos extra siempre se suman.
  const [previous] = isExtra
    ? []
    : await db
        .select({ id: scanPhotos.id, storageKey: scanPhotos.storageKey })
        .from(scanPhotos)
        .where(and(eq(scanPhotos.scanId, scanId), eq(scanPhotos.kind, kind)))
        .limit(1);

  try {
    await putAsset(key, buffer, detected.mime);
  } catch {
    return { ok: false, code: 'storage_failed', message: 'Could not store the image' };
  }

  const values = {
    storageKey: key,
    mimeType: detected.mime,
    sizeBytes: buffer.byteLength,
    uploadedByPersonId: requester.personId,
  };
  const [row] = previous
    ? await db
        .update(scanPhotos)
        .set({ ...values, createdAt: new Date() })
        .where(eq(scanPhotos.id, previous.id))
        .returning({ id: scanPhotos.id, kind: scanPhotos.kind, sizeBytes: scanPhotos.sizeBytes })
    : await db
        .insert(scanPhotos)
        .values({ scanId, kind, checksum: null, ...values })
        .returning({ id: scanPhotos.id, kind: scanPhotos.kind, sizeBytes: scanPhotos.sizeBytes });

  if (previous && previous.storageKey !== key) {
    await removeAsset(previous.storageKey).catch(() => {});
  }

  return { ok: true, data: { id: row.id, kind: row.kind, sizeBytes: row.sizeBytes } };
}

export async function listScanPhotos(input: { requester: PhotoRequester; scanId: string }): Promise<
  PhotoResult<{
    items: Array<{ id: string; kind: ScanPhotoKind; sizeBytes: number; createdAt: Date }>;
  }>
> {
  const [scan] = await db.select().from(passScans).where(eq(passScans.id, input.scanId)).limit(1);
  if (!scan) {
    return { ok: false, code: 'scan_not_found', message: 'Scan not found' };
  }
  const community = await communityOf(scan.communityId);
  if (!community) {
    return { ok: false, code: 'scan_not_found', message: 'Community not found' };
  }
  if (!canReadScan(input.requester, scan, community.organizationId)) {
    return { ok: false, code: 'photo_not_found', message: 'Scan not found' };
  }

  const rows = await db
    .select({
      id: scanPhotos.id,
      kind: scanPhotos.kind,
      sizeBytes: scanPhotos.sizeBytes,
      createdAt: scanPhotos.createdAt,
    })
    .from(scanPhotos)
    .where(eq(scanPhotos.scanId, input.scanId))
    // En el orden en que se tomaron: las extra quedan junto a la de la persona.
    .orderBy(asc(scanPhotos.createdAt), asc(scanPhotos.id));

  return { ok: true, data: { items: rows } };
}

export async function getScanPhoto(input: {
  requester: PhotoRequester;
  photoId: string;
}): Promise<PhotoResult<{ storageKey: string; mimeType: string }>> {
  const [photo] = await db
    .select()
    .from(scanPhotos)
    .where(eq(scanPhotos.id, input.photoId))
    .limit(1);
  if (!photo) {
    return { ok: false, code: 'photo_not_found', message: 'Photo not found' };
  }

  const [scan] = await db.select().from(passScans).where(eq(passScans.id, photo.scanId)).limit(1);
  if (!scan) {
    return { ok: false, code: 'photo_not_found', message: 'Photo not found' };
  }
  const community = await communityOf(scan.communityId);
  if (!community || !canReadScan(input.requester, scan, community.organizationId)) {
    return { ok: false, code: 'photo_not_found', message: 'Photo not found' };
  }

  return { ok: true, data: { storageKey: photo.storageKey, mimeType: photo.mimeType } };
}

/**
 * Borra las fotos vencidas en lotes: primero el objeto y después la fila, para
 * que un fallo del almacenamiento no deje filas apuntando a nada.
 */
export async function purgeScanPhotos(retentionDays: number): Promise<number> {
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
  let total = 0;

  for (;;) {
    const rows = await db
      .select({ id: scanPhotos.id, storageKey: scanPhotos.storageKey })
      .from(scanPhotos)
      .where(lt(scanPhotos.createdAt, cutoff))
      .limit(200);

    if (rows.length === 0) break;

    for (const row of rows) {
      await removeAsset(row.storageKey).catch(() => {});
    }
    await db.delete(scanPhotos).where(
      inArray(
        scanPhotos.id,
        rows.map((row) => row.id),
      ),
    );
    total += rows.length;
  }

  return total;
}
