import type { CurrentWeatherDto } from '@porteria/shared';

type RequestFn = <T>(
  path: string,
  options?: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown },
) => Promise<T>;

/** Clima actual de la comunidad de la sesión; puede volver `available: false`. */
export function getCurrentWeather(request: RequestFn) {
  return request<CurrentWeatherDto>('/api/weather/current');
}
