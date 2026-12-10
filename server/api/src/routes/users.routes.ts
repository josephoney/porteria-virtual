import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { requireRole, requireSelfOrRole } from '../middlewares/rbac.js';
import * as usersService from '../services/users.service.js';
import { validateMembershipScope } from '../services/memberships.service.js';
import { canAssignRole } from '../services/role-policy.service.js';
import { validateLocationUnit } from '../services/location-unit.service.js';
import { can } from '../services/admin-permissions.service.js';
import type { MembershipRole } from '@porteria/shared';
import {
  createUserSchema,
  updateUserSchema,
  deleteUserSchema,
  changePasswordSchema,
} from '../schemas/index.js';
import { PasswordPolicyError } from '../services/credentials.service.js';
import { getWorkstationForAccount } from '../services/workstation.service.js';

function getUser(request: FastifyRequest): usersService.Requester {
  const u = request.user;
  return {
    sub: u.sub,
    accountId: u.accountId,
    role: u.role,
    orgId: u.orgId,
    communityId: u.communityId ?? null,
    isPlatformAdmin: Boolean(u.isPlatformAdmin),
  };
}

export async function userRoutes(app: FastifyInstance) {
  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message:
          (err as { code?: string }).code === 'FAST_JWT_EXPIRED'
            ? 'Token expired'
            : 'Invalid token',
      });
    }
  });

  app.get('/me', async (request: FastifyRequest, reply: FastifyReply) => {
    const u = getUser(request);
    if (!u.accountId) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Legacy token rejected; sign in again',
      });
    }
    const profile = await usersService.getMe(u.accountId);
    if (!profile) return null;
    return {
      ...profile,
      activeMembership: {
        id: request.user.membershipId,
        role: u.role,
        organizationId: u.orgId,
        communityId: u.communityId,
        unitId: request.user.unitId ?? null,
      },
    };
  });

  /**
   * Puesto de trabajo de la sesión activa.
   *
   * La sesión puede quedar desactualizada cuando un administrador reasigna el
   * puesto, así que el panel del guardia lee acá en vez de confiar en el token.
   */
  app.get('/me/workstation', async (request: FastifyRequest, reply: FastifyReply) => {
    const u = getUser(request);
    if (!u.accountId) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Legacy token rejected; sign in again',
      });
    }

    const assignment = await getWorkstationForAccount(
      u.accountId,
      request.user.membershipId ?? null,
    );

    return (
      assignment ?? {
        membershipId: request.user.membershipId ?? '',
        communityId: u.communityId,
        accessPointId: null,
        name: null,
        type: null,
        direction: null,
        active: null,
      }
    );
  });

  app.patch('/me/password', async (request: FastifyRequest, reply: FastifyReply) => {
    const u = getUser(request);
    if (!u.accountId) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Legacy token rejected; sign in again',
      });
    }
    const body = changePasswordSchema.parse(request.body);
    let ok: boolean;
    try {
      if (body.currentPassword) {
        ok = await usersService.changePassword(u.accountId, body.currentPassword, body.newPassword);
      } else {
        // Sin contraseña actual sólo se admite cuando hay un cambio pendiente:
        // el ingreso ya probó la identidad y la temporal la conoce quien la
        // entregó, así que pedirla otra vez no protege nada.
        const pending = await usersService.hasPendingPasswordChange(u.accountId);
        if (!pending) {
          return reply.status(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Current password is required',
          });
        }
        await usersService.setOwnPassword(u.accountId, body.newPassword);
        ok = true;
      }
    } catch (err) {
      if (err instanceof PasswordPolicyError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: err.message,
        });
      }
      throw err;
    }
    if (!ok) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Current password is incorrect',
      });
    }
    return { message: 'Password changed' };
  });

  app.get(
    '/users',
    { preHandler: [requireRole('org_admin', 'community_admin')] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const u = getUser(request);
      if (!can(u, 'people.read', { organizationId: u.orgId, communityId: u.communityId })) {
        return reply
          .status(403)
          .send({ statusCode: 403, error: 'Forbidden', message: 'Insufficient permissions' });
      }
      const query = request.query as {
        page?: string;
        pageSize?: string;
        communityId?: string;
        search?: string;
        status?: string;
      };
      const page = parseInt(query.page || '1', 10);
      const pageSize = Math.min(parseInt(query.pageSize || '20', 10), 100);
      const status =
        query.status === 'active' || query.status === 'inactive' ? query.status : undefined;
      return usersService.listUsers(u, {
        page,
        pageSize,
        communityId: query.communityId,
        search: query.search?.trim() || undefined,
        status,
      });
    },
  );

  app.get(
    '/users/:id',
    { preHandler: [requireSelfOrRole('org_admin', 'community_admin')] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const u = getUser(request);
      if (!can(u, 'people.read', { organizationId: u.orgId, communityId: u.communityId })) {
        return reply
          .status(403)
          .send({ statusCode: 403, error: 'Forbidden', message: 'Insufficient permissions' });
      }
      const { id } = request.params as { id: string };
      const result = await usersService.getUserById(id, u);
      if (!result) {
        return reply
          .status(404)
          .send({ statusCode: 404, error: 'Not Found', message: 'User not found' });
      }
      return result;
    },
  );

  app.post(
    '/users',
    { preHandler: [requireRole('org_admin', 'community_admin')] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const u = getUser(request);
      if (!can(u, 'people.write', { organizationId: u.orgId, communityId: u.communityId })) {
        return reply
          .status(403)
          .send({ statusCode: 403, error: 'Forbidden', message: 'Insufficient permissions' });
      }
      const body = createUserSchema.parse(request.body);

      if (!canAssignRole(u, body.role as MembershipRole)) {
        return reply.status(403).send({
          statusCode: 403,
          error: 'Forbidden',
          message: 'No puedes asignar ese rol',
        });
      }

      const communityId = u.role === 'community_admin' ? u.communityId : (body.communityId ?? null);
      const requestedCommunityIds = body.communityIds?.length
        ? body.communityIds
        : communityId
          ? [communityId]
          : [];
      if (
        u.role === 'community_admin' &&
        requestedCommunityIds.some((id) => id !== u.communityId)
      ) {
        return reply.status(403).send({
          statusCode: 403,
          error: 'Forbidden',
          message: 'Community out of scope',
        });
      }
      if (requestedCommunityIds.length > 1 && (body.unitId || body.locationUnitId)) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Validation failed',
          message: 'A multi-community user cannot have a unit assignment',
        });
      }
      const scopeError = validateMembershipScope(
        body.role,
        requestedCommunityIds[0] ?? communityId,
        body.locationUnitId ?? body.unitId,
      );
      if (scopeError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Validation failed',
          message: scopeError,
        });
      }

      if (body.locationUnitId && communityId) {
        const location = await validateLocationUnit(body.locationUnitId, communityId);
        if (!location.ok) {
          const status = location.code === 'not_found' ? 404 : 400;
          return reply.status(status).send({
            statusCode: status,
            error: status === 404 ? 'Not Found' : 'Bad Request',
            message:
              location.code === 'not_found'
                ? 'Location unit not found in this community'
                : 'Location unit must be a leaf',
          });
        }
      }

      const result = await usersService.createUser(
        { ...body, communityId, communityIds: requestedCommunityIds },
        u,
        { ip: request.ip ?? null },
      );
      if (!result) {
        return reply.status(409).send({
          statusCode: 409,
          error: 'Conflict',
          message: 'Email already in use',
        });
      }

      return reply.status(201).send(result);
    },
  );

  app.post(
    '/users/:id/activation',
    { preHandler: [requireRole('org_admin', 'community_admin')] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const u = getUser(request);
      if (!can(u, 'people.write', { organizationId: u.orgId, communityId: u.communityId })) {
        return reply
          .status(403)
          .send({ statusCode: 403, error: 'Forbidden', message: 'Insufficient permissions' });
      }

      const { id } = request.params as { id: string };
      const result = await usersService.resendActivation(id, u, { ip: request.ip ?? null });

      if (!result.ok) {
        if (result.code === 'not_found') {
          return reply
            .status(404)
            .send({ statusCode: 404, error: 'Not Found', message: 'User not found' });
        }
        if (result.code === 'already_active') {
          return reply.status(409).send({
            statusCode: 409,
            error: 'Conflict',
            message: 'La cuenta ya eligió su contraseña',
            code: 'already_active',
          });
        }
        return reply.status(403).send({
          statusCode: 403,
          error: 'Forbidden',
          message: 'User out of scope',
        });
      }

      return reply.send({
        emailSent: result.emailSent,
        ...(result.activationUrl ? { activationUrl: result.activationUrl } : {}),
      });
    },
  );

  app.patch(
    '/users/:id',
    { preHandler: [requireRole('org_admin', 'community_admin')] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const u = getUser(request);
      if (!can(u, 'people.write', { organizationId: u.orgId, communityId: u.communityId })) {
        return reply
          .status(403)
          .send({ statusCode: 403, error: 'Forbidden', message: 'Insufficient permissions' });
      }
      const { id } = request.params as { id: string };
      const body = updateUserSchema.parse(request.body);
      const result = await usersService.updateUser(id, body, u);
      if (!result) {
        return reply
          .status(404)
          .send({ statusCode: 404, error: 'Not Found', message: 'User not found' });
      }

      return result;
    },
  );

  /**
   * Elimina la cuenta del usuario.
   *
   * No es lo mismo que quitar una asignación: acá desaparecen la cuenta y todas
   * sus membresías, y la persona queda solo en el historial. El cuerpo pide el
   * correo para que nadie borre por error desde la fila de al lado.
   */
  app.delete(
    '/users/:id',
    { preHandler: [requireRole('org_admin', 'community_admin')] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const u = getUser(request);
      if (!can(u, 'people.write', { organizationId: u.orgId, communityId: u.communityId })) {
        return reply
          .status(403)
          .send({ statusCode: 403, error: 'Forbidden', message: 'Insufficient permissions' });
      }
      const { id } = request.params as { id: string };
      const body = deleteUserSchema.parse(request.body ?? {});
      const result = await usersService.deleteUser(id, u, body.confirmEmail);

      if (result.ok) return reply.status(204).send();

      if (result.code === 'not_found') {
        return reply.status(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'User not found',
          code: 'not_found',
        });
      }
      if (result.code === 'self') {
        return reply.status(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'No puedes eliminar tu propia cuenta',
          code: 'self',
        });
      }
      if (result.code === 'last_org_admin') {
        return reply.status(409).send({
          statusCode: 409,
          error: 'Conflict',
          message: 'No puedes eliminar la última cuenta de administrador de la organización',
          code: 'last_org_admin',
        });
      }
      if (result.code === 'other_org') {
        return reply.status(409).send({
          statusCode: 409,
          error: 'Conflict',
          message: 'La cuenta también pertenece a otra organización o comunidad',
          code: 'other_org',
        });
      }
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'User out of scope',
        code: 'forbidden',
      });
    },
  );
}
