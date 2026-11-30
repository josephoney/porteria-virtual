import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { requireRole } from '../middlewares/rbac.js';
import { guardRosterQuerySchema, updateGuardProfileSchema } from '../schemas/index.js';
import {
  getGuardDetail,
  listGuardRoster,
  updateGuardProfile,
  type GuardOperationsRequester,
} from '../services/guard-operations.service.js';

function requesterOf(request: FastifyRequest): GuardOperationsRequester {
  const user = request.user;
  return {
    sub: user.sub,
    personId: user.personId ?? null,
    accountId: user.accountId ?? null,
    role: user.role,
    orgId: user.orgId,
    communityId: user.communityId ?? null,
    membershipId: user.membershipId,
    isPlatformAdmin: Boolean(user.isPlatformAdmin),
  };
}

function sendError(
  reply: FastifyReply,
  code: 'not_found' | 'forbidden' | 'invalid',
) {
  const status = code === 'not_found' ? 404 : code === 'forbidden' ? 403 : 400;
  return reply.status(status).send({
    statusCode: status,
    error: status === 404 ? 'Not Found' : status === 403 ? 'Forbidden' : 'Bad Request',
    message: code,
  });
}

export async function guardOperationsRoutes(app: FastifyInstance) {
  app.get(
    '/communities/:communityId/access-points/:accessPointId/guard-roster',
    { preHandler: [requireRole('community_admin', 'org_admin')] },
    async (request, reply) => {
      const { communityId, accessPointId } = request.params as {
        communityId: string;
        accessPointId: string;
      };
      const query = guardRosterQuerySchema.parse(request.query);
      const result = await listGuardRoster({
        requester: requesterOf(request),
        communityId,
        accessPointId,
        date: query.date,
      });
      if (!result.ok) return sendError(reply, result.code);
      return reply.send(result.data);
    },
  );

  app.get(
    '/communities/:communityId/guards/:personId',
    { preHandler: [requireRole('community_admin', 'org_admin', 'guard')] },
    async (request, reply) => {
      const { communityId, personId } = request.params as {
        communityId: string;
        personId: string;
      };
      const result = await getGuardDetail({
        requester: requesterOf(request),
        communityId,
        personId,
      });
      if (!result.ok) return sendError(reply, result.code);
      return reply.send(result.data);
    },
  );

  app.patch(
    '/communities/:communityId/guards/:personId/profile',
    { preHandler: [requireRole('community_admin', 'org_admin', 'guard')] },
    async (request, reply) => {
      const { communityId, personId } = request.params as {
        communityId: string;
        personId: string;
      };
      const body = updateGuardProfileSchema.parse(request.body);
      const result = await updateGuardProfile({
        requester: requesterOf(request),
        communityId,
        personId,
        data: body,
      });
      if (!result.ok) return sendError(reply, result.code);
      return reply.send(result.data);
    },
  );
}
