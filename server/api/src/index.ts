import './env.js';
import Fastify, { type FastifyRequest, type FastifyReply } from 'fastify';
import fjwt from '@fastify/jwt';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import { registerMembershipGuard } from './plugins/auth.js';
import { startOutboxWorker, stopOutboxWorker } from './workers/outbox.worker.js';
import { startPassAlertsWorker, stopPassAlertsWorker } from './workers/pass-alerts.worker.js';
import { startRetentionWorker, stopRetentionWorker } from './workers/retention.worker.js';
import config, { validateConfig } from './config.js';
import { errorHandler } from './plugins/error-handler.js';
import { createDb } from '@porteria/database';
import { sql } from 'drizzle-orm';
import { redactSensitiveUrl } from './lib/log-redaction.js';
import { recordRequest, renderMetrics } from './lib/metrics.js';

export async function buildApp() {
  const warnings = validateConfig();
  if (config.isProduction && warnings.length > 0) {
    throw new Error(`Invalid production configuration: ${warnings.join('; ')}`);
  }

  const app = Fastify({
    trustProxy: config.trustProxy,
    bodyLimit: config.requestBodyLimit,
    logger: {
      level: config.logLevel,
      serializers: {
        req(request: FastifyRequest) {
          return {
            method: request.method,
            url: redactSensitiveUrl(request.url),
            host: request.hostname,
            remoteAddress: request.ip,
          };
        },
      },
    },
  });

  // Core plugins
  await app.register(cors, {
    origin: config.corsOrigins.length > 0 ? config.corsOrigins : false,
    credentials: true,
    // The browser only sees safelisted headers unless they are named here.
    // `Content-Disposition` carries the exported file name.
    exposedHeaders: ['X-Total-Count', 'Content-Disposition'],
  });
  await app.register(multipart, { limits: { fileSize: 500 * 1024 } });
  await errorHandler(app);
  await app.register(fjwt, { secret: config.jwt.secret });
  registerMembershipGuard(app);

  app.addHook('onRequest', async (request, reply) => {
    reply.header('X-Request-Id', request.id);
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Referrer-Policy', 'no-referrer');
    reply.header('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    reply.header('Cross-Origin-Opener-Policy', 'same-origin');
    reply.header('Cross-Origin-Resource-Policy', 'same-site');
    if (config.isProduction) {
      reply.header(
        'Strict-Transport-Security',
        `max-age=${config.security.hstsMaxAgeSeconds}; includeSubDomains`,
      );
    }
  });

  app.addHook('onResponse', async (request, reply) => {
    recordRequest(request.method, reply.statusCode, reply.elapsedTime);
  });

  // Database
  let db: ReturnType<typeof createDb> | null = null;
  try {
    db = createDb();
    app.decorate('db', db);
    app.log.info('Database connected');
  } catch (err) {
    app.log.error('Database connection failed');
    throw err;
  }

  if (!db) {
    throw new Error('Database connection was not created');
  }
  const database = db;

  if (warnings.length > 0) {
    app.log.warn({ warnings }, 'Configuration warnings');
  }

  // Health
  app.get('/health', async () => ({
    status: 'ok',
    service: 'api',
    version: config.version,
    timestamp: Date.now(),
  }));

  app.get('/ready', async (_request, reply) => {
    try {
      await database.execute(sql`select 1`);
      return {
        status: 'ready',
        service: 'api',
        db: 'ok',
        outboxWorker: config.outbox.workerEnabled ? 'enabled' : 'disabled',
        timestamp: Date.now(),
      };
    } catch {
      return reply.status(503).send({
        status: 'not_ready',
        service: 'api',
        db: 'error',
        timestamp: Date.now(),
      });
    }
  });

  if (config.observability.metricsEnabled) {
    app.get('/metrics', async (_request, reply) => {
      reply.type('text/plain; version=0.0.4; charset=utf-8');
      return renderMetrics();
    });
  }

  app.get('/api/version', async () => ({
    service: 'porteria-api',
    api: config.api.version,
    contract: config.api.contractVersion,
    version: config.version,
    env: config.env,
  }));

  app.get('/api/features', async () => config.features);

  // Auth middleware factory
  const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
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
  };

  // Routes
  const { authRoutes } = await import('./routes/auth.routes.js');
  await app.register(authRoutes, { prefix: '/api/auth' });

  const { passwordResetRoutes } = await import('./routes/password-reset.routes.js');
  await app.register(passwordResetRoutes, { prefix: '/api/auth' });

  const { publicRoutes } = await import('./routes/public.routes.js');
  await app.register(publicRoutes, { prefix: '/api/public' });

  const { invitationRoutes } = await import('./routes/invitations.routes.js');
  await app.register(invitationRoutes, { prefix: '/api/invitations' });

  const { platformRoutes } = await import('./routes/platform.routes.js');
  await app.register(platformRoutes, { prefix: '/api/platform' });

  const { userRoutes } = await import('./routes/users.routes.js');
  await app.register(userRoutes, { prefix: '/api' });

  const { accountPasswordRoutes } = await import('./routes/account-password.routes.js');
  await app.register(accountPasswordRoutes, { prefix: '/api/accounts' });

  const { peopleRoutes } = await import('./routes/people.routes.js');
  await app.register(peopleRoutes, { prefix: '/api/people' });

  const { assetRoutes } = await import('./routes/assets.routes.js');
  await app.register(assetRoutes, { prefix: '/api/assets' });

  const { membershipRoutes } = await import('./routes/memberships.routes.js');
  await app.register(membershipRoutes, { prefix: '/api/memberships' });

  const { communityRoutes } = await import('./routes/communities.routes.js');
  await app.register(communityRoutes, { prefix: '/api/communities' });

  const { organizationAdminRoutes } = await import('./routes/organization-admin.routes.js');
  await app.register(organizationAdminRoutes, { prefix: '/api/organizations' });

  const { sectionRoutes } = await import('./routes/sections.routes.js');
  await app.register(sectionRoutes, { prefix: '/api/sections' });

  const { unitRoutes } = await import('./routes/units.routes.js');
  await app.register(unitRoutes, { prefix: '/api/units' });

  const { structureRoutes } = await import('./routes/structures.routes.js');
  await app.register(structureRoutes, { prefix: '/api/location-structures' });
  await app.register(structureRoutes, {
    prefix: '/api/communities/:communityId/location-structures',
  });

  const { locationNodeRoutes } = await import('./routes/location-nodes.routes.js');
  await app.register(locationNodeRoutes, { prefix: '/api/location-units' });

  const { callsRoutes } = await import('./routes/calls.routes.js');
  await app.register(callsRoutes, { prefix: '/api/calls' });

  const { internalCallsRoutes } = await import('./routes/calls.routes.js');
  await app.register(internalCallsRoutes, { prefix: '/api/internal/calls' });

  const { eventsRoutes, internalEventsRoutes } = await import('./routes/events.routes.js');
  await app.register(eventsRoutes, { prefix: '/api/events' });
  await app.register(internalEventsRoutes, { prefix: '/api/internal/events' });

  const { kiosksRoutes, dashboardRoutes, internalKioskRoutes } =
    await import('./routes/kiosks.routes.js');
  await app.register(kiosksRoutes, { prefix: '/api/kiosks' });
  await app.register(dashboardRoutes, { prefix: '/api/dashboard' });
  await app.register(internalKioskRoutes, { prefix: '/api/internal/kiosks' });

  const { relaysRoutes, internalRelayRoutes } = await import('./routes/relays.routes.js');
  await app.register(relaysRoutes, { prefix: '/api/kiosks' });
  await app.register(internalRelayRoutes, { prefix: '/api/internal/relays' });

  const { reportsRoutes } = await import('./routes/reports.routes.js');
  await app.register(reportsRoutes, { prefix: '/api/reports' });

  const { internalOutboxRoutes } = await import('./routes/outbox.routes.js');
  await app.register(internalOutboxRoutes, { prefix: '/api/internal/outbox' });

  const { passRoutes } = await import('./routes/pass.routes.js');
  await app.register(passRoutes, { prefix: '/api/passes' });

  const { publicPassRoutes } = await import('./routes/public-pass.routes.js');
  await app.register(publicPassRoutes, { prefix: '/api/public/passes' });

  const { accessRoutes } = await import('./routes/access.routes.js');
  await app.register(accessRoutes, { prefix: '/api/access' });

  const { scanPhotoRoutes } = await import('./routes/scan-photos.routes.js');
  await app.register(scanPhotoRoutes);

  const { accessPointRoutes } = await import('./routes/access-point.routes.js');
  await app.register(accessPointRoutes, { prefix: '/api/communities' });

  const { guardShiftRoutes } = await import('./routes/guard-shift.routes.js');
  await app.register(guardShiftRoutes, { prefix: '/api/guard' });

  const { guardOperationsRoutes } = await import('./routes/guard-operations.routes.js');
  await app.register(guardOperationsRoutes, { prefix: '/api' });

  const { bitacoraRoutes } = await import('./routes/bitacora.routes.js');
  await app.register(bitacoraRoutes, { prefix: '/api/bitacora' });

  const { alertsRoutes } = await import('./routes/alerts.routes.js');
  await app.register(alertsRoutes, { prefix: '/api/alerts' });

  const { weatherRoutes } = await import('./routes/weather.routes.js');
  await app.register(weatherRoutes, { prefix: '/api/weather' });

  await startOutboxWorker(app.log);
  startPassAlertsWorker();
  startRetentionWorker();
  app.addHook('onClose', async () => {
    stopOutboxWorker();
    stopPassAlertsWorker();
    stopRetentionWorker();
  });

  return { app, authenticate };
}

export async function start() {
  const { app } = await buildApp();
  try {
    await app.listen({ port: config.port, host: config.host });
    return app;
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

const isMainModule = process.argv[1]?.includes('index');
if (isMainModule) {
  start();
}
