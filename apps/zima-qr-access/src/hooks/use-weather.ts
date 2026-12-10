import type { CurrentWeatherDto } from '@porteria/shared';
import { useCallback, useState } from 'react';

import { getCurrentWeather } from '@/api/weather';
import { useAuth } from '@/auth/AuthContext';
import { useFocusReload } from '@/hooks/use-focus-reload';

/** El clima cambia despacio: diez minutos entre consultas alcanzan. */
const REFRESH_MS = 10 * 60 * 1000;

/**
 * Último clima bueno de la sesión.
 *
 * Vive fuera del componente para que cambiar de pestaña no borre la lectura:
 * la tarjeta se repinta al instante mientras la consulta viaja en segundo
 * plano.
 */
let lastKnown: CurrentWeatherDto | null = null;

/**
 * Clima de la comunidad de la sesión, o `null` cuando no se puede mostrar.
 *
 * Los fallos de red no vacían la tarjeta: se conserva el último clima conocido
 * y la hora sigue avanzando. Cuando la API responde `available: false` —sin
 * coordenadas o integración apagada— sí se deja de mostrar el clima.
 */
export function useWeather(): CurrentWeatherDto | null {
  const { session, request } = useAuth();
  const [weather, setWeather] = useState<CurrentWeatherDto | null>(lastKnown);

  const load = useCallback(async () => {
    if (!session) return;
    try {
      const payload = await getCurrentWeather(request);
      if (payload.available) {
        lastKnown = payload;
        setWeather(payload);
      } else {
        lastKnown = null;
        setWeather(null);
      }
    } catch {
      // Sin red se mantiene la última lectura; no hay nada que mostrar distinto.
    }
  }, [request, session]);

  useFocusReload(load, { everyMs: REFRESH_MS, silentRun: load });

  return weather;
}
