import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { currentWeather } from '../services/weather.service.js';

/**
 * Clima del Inicio.
 *
 * La comunidad sale del token y no de la URL: cada sesión consulta el clima de
 * su propia comunidad, y la app nunca ve las coordenadas.
 */
export async function weatherRoutes(app: FastifyInstance) {
  app.get('/current', async (request: FastifyRequest, reply: FastifyReply) => {
    const user = request.user;
    if (!user?.accountId) {
      return reply
        .status(401)
        .send({ statusCode: 401, error: 'Unauthorized', message: 'Invalid token' });
    }

    const payload = await currentWeather(user.communityId, request.log);
    // La caché real vive en la API; en el dispositivo basta un minuto.
    reply.header('Cache-Control', 'private, max-age=60');
    return payload;
  });
}
