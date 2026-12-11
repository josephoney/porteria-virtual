import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

const { conditionLabel, currentWeather, fetchWeather, resetWeatherCache, weatherForCommunity } =
  await import('../src/services/weather.service.js');

const source = {
  enabled: true,
  baseUrl: 'https://weather.test/v1/forecast',
  timeoutMs: 50,
  cacheTtlMs: 10 * 60 * 1000,
};
const coords = { latitude: 4.711, longitude: -74.0721 };
const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  resetWeatherCache();
});

function weatherResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function stubFetch(handler: (input: URL) => Promise<Response>): void {
  globalThis.fetch = handler as unknown as typeof fetch;
}

describe('clima del Inicio', () => {
  it('traduce los códigos de la fuente a condiciones cortas', () => {
    assert.equal(conditionLabel(0), 'Despejado');
    assert.equal(conditionLabel(2), 'Parcialmente nublado');
    assert.equal(conditionLabel(3), 'Nublado');
    assert.equal(conditionLabel(63), 'Lluvia');
    assert.equal(conditionLabel(80), 'Chubascos');
    assert.equal(conditionLabel(96), 'Tormenta');
    assert.equal(conditionLabel(42), 'Clima variable');
  });

  it('consulta con las coordenadas de la comunidad y traduce la respuesta', async () => {
    let requested: URL | null = null;
    stubFetch(async (input) => {
      requested = input;
      return weatherResponse({ current: { temperature_2m: 20.46, weather_code: 1, is_day: 1 } });
    });

    const payload = await fetchWeather(coords, source);
    assert.ok(requested);
    assert.equal(requested.hostname, 'weather.test');
    assert.equal(requested.searchParams.get('latitude'), '4.7110');
    assert.equal(requested.searchParams.get('longitude'), '-74.0721');
    assert.equal(requested.searchParams.get('current'), 'temperature_2m,weather_code,is_day');
    assert.equal(requested.searchParams.get('timezone'), 'auto');

    assert.equal(payload.available, true);
    if (!payload.available) return;
    assert.equal(payload.temperatureC, 20.5);
    assert.equal(payload.condition, 'Parcialmente nublado');
    assert.equal(payload.code, 1);
    assert.equal(payload.isDay, true);
    assert.ok(Number.isFinite(Date.parse(payload.updatedAt)));
  });

  it('marca la noche cuando la fuente informa is_day 0', async () => {
    stubFetch(async () =>
      weatherResponse({ current: { temperature_2m: 12, weather_code: 0, is_day: 0 } }),
    );

    const payload = await fetchWeather(coords, source);
    assert.equal(payload.available, true);
    if (!payload.available) return;
    assert.equal(payload.isDay, false);
  });

  it('no rompe la tarjeta cuando la fuente responde con error', async () => {
    const warnings: string[] = [];
    stubFetch(async () => weatherResponse({}, 503));

    const payload = await fetchWeather(coords, source, {
      warn: (_payload, message) => warnings.push(message),
    });
    assert.deepEqual(payload, { available: false });
    assert.equal(warnings.length, 1);
  });

  it('se degrada a sin clima cuando la fuente tarda o no hay red', async () => {
    const warnings: Array<Record<string, unknown>> = [];
    stubFetch(async () => {
      throw new Error('connect ECONNREFUSED 10.0.0.1:443');
    });

    const payload = await fetchWeather(coords, source, {
      warn: (detail) => warnings.push(detail),
    });
    assert.deepEqual(payload, { available: false });
    assert.equal(warnings.length, 1);
    assert.equal(
      (warnings[0].reason as { message?: string }).message,
      'connect ECONNREFUSED 10.0.0.1:443',
    );
  });

  it('responde sin clima y sin consultar la fuente si falta la comunidad o la integración está apagada', async () => {
    let called = false;
    stubFetch(async () => {
      called = true;
      return weatherResponse({});
    });

    assert.deepEqual(await currentWeather(null), { available: false });
    assert.deepEqual(
      await currentWeather('community-1', undefined, { ...source, enabled: false }),
      {
        available: false,
      },
    );
    assert.equal(called, false);
  });

  it('cachea el clima por comunidad y no repite la consulta', async () => {
    let calls = 0;
    stubFetch(async () => {
      calls += 1;
      return weatherResponse({ current: { temperature_2m: 10, weather_code: 3, is_day: 1 } });
    });

    const first = await weatherForCommunity('community-1', coords, source);
    const second = await weatherForCommunity('community-1', coords, source);

    assert.equal(calls, 1);
    assert.deepEqual(second, first);
  });

  it('agrega la ciudad del perfil sin pedirle nada extra a la fuente', async () => {
    stubFetch(async () =>
      weatherResponse({ current: { temperature_2m: 10, weather_code: 3, is_day: 1 } }),
    );

    const payload = await weatherForCommunity(
      'community-1',
      coords,
      source,
      undefined,
      'Bogotá, Cundinamarca',
    );
    assert.equal(payload.available, true);
    if (!payload.available) return;
    assert.equal(payload.location, 'Bogotá, Cundinamarca');
  });

  it('omite la ciudad cuando el perfil no la tiene', async () => {
    stubFetch(async () =>
      weatherResponse({ current: { temperature_2m: 10, weather_code: 3, is_day: 1 } }),
    );

    const payload = await weatherForCommunity('community-1', coords, source);
    assert.equal(payload.available, true);
    if (!payload.available) return;
    assert.equal(payload.location, undefined);
  });

  it('vuelve a consultar cuando la caché vence', async () => {
    let calls = 0;
    stubFetch(async () => {
      calls += 1;
      return weatherResponse({ current: { temperature_2m: 10, weather_code: 3, is_day: 1 } });
    });

    await weatherForCommunity('community-1', coords, { ...source, cacheTtlMs: 0 });
    await weatherForCommunity('community-1', coords, { ...source, cacheTtlMs: 0 });
    assert.equal(calls, 2);
  });

  it('no guarda los fallos: el siguiente intento vuelve a consultar', async () => {
    let calls = 0;
    stubFetch(async () => {
      calls += 1;
      return weatherResponse({}, 500);
    });

    assert.deepEqual(await weatherForCommunity('community-1', coords, source), {
      available: false,
    });
    assert.deepEqual(await weatherForCommunity('community-1', coords, source), {
      available: false,
    });
    assert.equal(calls, 2);
  });
});
