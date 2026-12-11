import { eq } from 'drizzle-orm';
import { createDb } from '@porteria/database';
import { communities } from '@porteria/database/schema';
import type { CurrentWeatherDto, WeatherNowDto } from '@porteria/shared';
import { placeLabel } from '@porteria/shared';
import config from '../config.js';

const db = createDb();

/**
 * Códigos WMO de la fuente, agrupados como los lee un guardia en la puerta.
 * La traducción vive en la API: la app sólo pinta lo que recibe.
 */
const WMO_CONDITIONS: ReadonlyArray<{ from: number; to: number; label: string }> = [
  { from: 0, to: 0, label: 'Despejado' },
  { from: 1, to: 2, label: 'Parcialmente nublado' },
  { from: 3, to: 3, label: 'Nublado' },
  { from: 45, to: 48, label: 'Niebla' },
  { from: 51, to: 57, label: 'Llovizna' },
  { from: 61, to: 67, label: 'Lluvia' },
  { from: 71, to: 77, label: 'Nieve' },
  { from: 80, to: 82, label: 'Chubascos' },
  { from: 85, to: 86, label: 'Nevada' },
  { from: 95, to: 99, label: 'Tormenta' },
];

/** Un código que la tabla no conoce no rompe la tarjeta: se nombra en genérico. */
export function conditionLabel(code: number): string {
  const row = WMO_CONDITIONS.find(({ from, to }) => code >= from && code <= to);
  return row?.label ?? 'Clima variable';
}

export interface WeatherLogger {
  warn: (payload: Record<string, unknown>, message: string) => void;
}

export interface WeatherSource {
  enabled: boolean;
  baseUrl: string;
  timeoutMs: number;
  cacheTtlMs: number;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

const cache = new Map<string, { payload: CurrentWeatherDto; fetchedAt: number }>();

/** Sólo para pruebas: la caché vive lo que vive el proceso. */
export function resetWeatherCache(): void {
  cache.clear();
}

function resolveSource(overrides: Partial<WeatherSource> = {}): WeatherSource {
  return {
    enabled: overrides.enabled ?? config.weather.enabled,
    baseUrl: overrides.baseUrl ?? config.weather.baseUrl,
    timeoutMs: overrides.timeoutMs ?? config.weather.timeoutMs,
    cacheTtlMs: overrides.cacheTtlMs ?? config.weather.cacheTtlMs,
  };
}

function reasonFrom(error: unknown): { name: string; message: string } {
  if (error instanceof Error) return { name: error.name, message: error.message };
  return { name: 'Error', message: String(error) };
}

/**
 * Pide el clima a la fuente y lo traduce, sin caché.
 *
 * Cualquier fallo —sin red, fuente lenta, respuesta inesperada— se resuelve
 * como "no disponible": la tarjeta de Inicio sigue mostrando día y hora.
 */
export async function fetchWeather(
  coords: Coordinates,
  source: WeatherSource,
  log?: WeatherLogger,
): Promise<CurrentWeatherDto> {
  const url = new URL(source.baseUrl);
  url.searchParams.set('latitude', coords.latitude.toFixed(4));
  url.searchParams.set('longitude', coords.longitude.toFixed(4));
  url.searchParams.set('current', 'temperature_2m,weather_code,is_day');
  url.searchParams.set('timezone', 'auto');

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(source.timeoutMs) });
    if (!response.ok) {
      log?.warn({ status: response.status }, 'La fuente del clima respondió con error');
      return { available: false };
    }

    const body = (await response.json()) as {
      current?: { temperature_2m?: unknown; weather_code?: unknown; is_day?: unknown };
    };
    const temperature = body.current?.temperature_2m;
    const code = body.current?.weather_code;
    if (typeof temperature !== 'number' || typeof code !== 'number') {
      log?.warn({}, 'La fuente del clima respondió sin los datos esperados');
      return { available: false };
    }

    const weather: WeatherNowDto = {
      available: true,
      temperatureC: Math.round(temperature * 10) / 10,
      condition: conditionLabel(code),
      code,
      // La fuente manda 0/1; si no lo manda, se asume de día.
      isDay: body.current?.is_day !== 0,
      updatedAt: new Date().toISOString(),
    };
    return weather;
  } catch (error) {
    // El fallo no se cachea: el próximo foco de la pantalla reintenta.
    log?.warn({ reason: reasonFrom(error) }, 'No se pudo consultar el clima');
    return { available: false };
  }
}

async function communityPlace(communityId: string, log?: WeatherLogger) {
  try {
    const [row] = await db
      .select({
        latitude: communities.latitude,
        longitude: communities.longitude,
        municipality: communities.municipality,
        department: communities.department,
        country: communities.country,
      })
      .from(communities)
      .where(eq(communities.id, communityId))
      .limit(1);
    if (!row || row.latitude === null || row.longitude === null) return null;

    const latitude = Number(row.latitude);
    const longitude = Number(row.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

    // La app muestra la ciudad del perfil (la que se eligió en el mapa).
    const place = placeLabel({
      municipality: row.municipality,
      department: row.department,
      country: row.country,
    });
    return { latitude, longitude, place };
  } catch (error) {
    log?.warn({ reason: reasonFrom(error) }, 'No se pudieron leer las coordenadas de la comunidad');
    return null;
  }
}

/**
 * Clima de una comunidad con caché.
 *
 * Una consulta sirve a todos los guardias de la comunidad durante
 * `cacheTtlMs`; los fallos no se guardan para reintentar en el próximo foco.
 */
export async function weatherForCommunity(
  communityId: string,
  coords: Coordinates,
  source: WeatherSource,
  log?: WeatherLogger,
  place?: string | null,
): Promise<CurrentWeatherDto> {
  const cached = cache.get(communityId);
  if (cached && Date.now() - cached.fetchedAt < source.cacheTtlMs) return cached.payload;

  const fresh = await fetchWeather(coords, source, log);
  // El clima es de la fuente; la ciudad del perfil de la comunidad.
  const payload: CurrentWeatherDto =
    fresh.available && place ? { ...fresh, location: place } : fresh;
  if (payload.available) {
    cache.set(communityId, { payload, fetchedAt: Date.now() });
  } else {
    cache.delete(communityId);
  }
  return payload;
}

/**
 * Clima actual de una comunidad.
 *
 * Las coordenadas no salen del servidor: la app sólo recibe los grados, la
 * condición y si es de día.
 */
export async function currentWeather(
  communityId: string | null | undefined,
  log?: WeatherLogger,
  overrides: Partial<WeatherSource> = {},
): Promise<CurrentWeatherDto> {
  const source = resolveSource(overrides);
  if (!communityId || !source.enabled) return { available: false };

  const found = await communityPlace(communityId, log);
  if (!found) return { available: false };

  return weatherForCommunity(communityId, found, source, log, found.place);
}
