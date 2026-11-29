import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import config from '../config.js';
import { requireRole } from '../middlewares/rbac.js';
import { readAsset } from '../services/asset-storage.service.js';
import {
  getScanPhoto,
  listScanPhotos,
  saveScanPhoto,
  type PhotoErrorCode,
  type PhotoRequester,
  type ScanPhotoKind,
} from '../services/scan-photo.service.js';

function requesterOf(request: FastifyRequest): PhotoRequester {
  const user = request.user;
  return {
    personId: user.personId ?? '',
    accountId: user.accountId ?? user.sub,
    role: user.role,
    orgId: user.orgId,
    communityId: user.communityId,
    isPlatformAdmin: user.isPlatformAdmin,
  };
}

const STATUS: Record<PhotoErrorCode, number> = {
  scan_not_found: 404,
  not_your_scan: 403,
  no_active_shift: 403,
  scan_too_old: 409,
  scan_rejected: 409,
  evidence_disabled: 409,
  unsupported_type: 400,
  too_large: 400,
  photo_not_found: 404,
  storage_failed: 500,
};

function sendError(reply: FastifyReply, code: PhotoErrorCode, message: string) {
  return reply.status(STATUS[code]).send({
    statusCode: STATUS[code],
    error: STATUS[code] === 404 ? 'Not Found' : STATUS[code] === 403 ? 'Forbidden' : 'Bad Request',
    message,
    code,
  });
}

export async function scanPhotoRoutes(app: FastifyInstance) {
  app.post(
    '/api/access/scans/:id/photos',
    { preHandler: [requireRole('guard')] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const { kind } = request.query as { kind?: string };
      if (kind !== 'person' && kind !== 'vehicle') {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'kind must be person or vehicle',
          code: 'invalid_kind',
        });
      }

      let data;
      try {
        data = await request.file({
          limits: { fileSize: config.photos.maxBytes, files: 1 },
        });
      } catch {
        return sendError(reply, 'too_large', 'The image is too large');
      }
      if (!data) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'file is required',
        });
      }

      let buffer: Buffer;
      try {
        buffer = await data.toBuffer();
      } catch {
        return sendError(reply, 'too_large', 'The image is too large');
      }

      const result = await saveScanPhoto({
        requester: requesterOf(request),
        scanId: id,
        kind: kind as ScanPhotoKind,
        buffer,
        maxBytes: config.photos.maxBytes,
      });
      if (!result.ok) return sendError(reply, result.code, result.message);
      return reply.status(201).send(result.data);
    },
  );

  app.get(
    '/api/access/scans/:id/photos',
    { preHandler: [requireRole('community_admin', 'org_admin', 'operator', 'guard')] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const result = await listScanPhotos({ requester: requesterOf(request), scanId: id });
      if (!result.ok) return sendError(reply, result.code, result.message);
      return reply.send(result.data);
    },
  );

  app.get(
    '/api/scan-photos/:id/content',
    { preHandler: [requireRole('community_admin', 'org_admin', 'operator', 'guard')] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const result = await getScanPhoto({ requester: requesterOf(request), photoId: id });
      if (!result.ok) return sendError(reply, result.code, result.message);
      reply.header('Cache-Control', 'private, max-age=300');
      return reply.type(result.data.mimeType).send(await readAsset(result.data.storageKey));
    },
  );
}
