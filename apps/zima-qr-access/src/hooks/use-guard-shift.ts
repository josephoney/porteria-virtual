import type {
  AccessPoint,
  GuardShiftCurrentResponse,
  GuardShiftHistoryItem,
} from '@porteria/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getCurrentShift, listAccessPoints, listShifts } from '@/api/shifts';
import { useAuth } from '@/auth/AuthContext';
import { errorMessage } from '@/lib/errors';

export interface GuardShiftState {
  current: GuardShiftCurrentResponse | null;
  accessPoints: AccessPoint[];
  history: GuardShiftHistoryItem[];
  loading: boolean;
  error: string | null;
  /** Recarga turno, accesos e historial. `silent` no muestra el estado de carga. */
  reload: (options?: { silent?: boolean }) => Promise<void>;
  /** Permite aplicar la respuesta de iniciar/cambiar/cerrar sin esperar el fetch. */
  setCurrent: (value: GuardShiftCurrentResponse) => void;
}

/**
 * Turno del guardia, compartido por Inicio, Turno y Accesos.
 *
 * Cada pestaña lo vuelve a pedir al recibir el foco en vez de compartir estado
 * global: son tres pestañas y el turno cambia desde el servidor cuando otro
 * dispositivo lo cierra, así que un valor guardado en memoria se queda viejo.
 */
export function useGuardShift(): GuardShiftState {
  const { session, request } = useAuth();
  const [current, setCurrent] = useState<GuardShiftCurrentResponse | null>(null);
  const [accessPoints, setAccessPoints] = useState<AccessPoint[]>([]);
  const [history, setHistory] = useState<GuardShiftHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // La primera carga muestra el estado de carga; las que dispara el foco de la
  // pestaña refrescan en silencio para no tapar la pantalla con un spinner.
  const loadedOnce = useRef(false);

  const reload = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!session) {
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
      try {
        const communityId = session.activeMembership.communityId;
        const [shift, points, shifts] = await Promise.all([
          getCurrentShift(request),
          communityId
            ? listAccessPoints(request, communityId)
            : Promise.resolve({ items: [] as AccessPoint[] }),
          listShifts(request, { page: 1, pageSize: 10 }),
        ]);
        setCurrent(shift);
        setAccessPoints(points.items);
        setHistory(shifts.items);
        setError(null);
      } catch (loadError) {
        setError(errorMessage(loadError));
      } finally {
        loadedOnce.current = true;
        setLoading(false);
      }
    },
    [request, session],
  );

  useFocusEffect(
    useCallback(() => {
      void reload({ silent: loadedOnce.current });
    }, [reload]),
  );

  return { current, accessPoints, history, loading, error, reload, setCurrent };
}

/**
 * Segundos del turno abierto, contados con un reloj local.
 *
 * El API devuelve la duración solo al consultar el turno, así que sin este
 * reloj la cifra se quedaba congelada entre recargas. Acepta `Date` (lo que
 * trae `GuardShift`) y la cadena ISO que llega de otras respuestas.
 */
export function useShiftElapsed(startedAt?: Date | string | null): number {
  const [now, setNow] = useState(() => Date.now());
  const startedAtMs = startedAt ? new Date(startedAt).getTime() : null;

  useEffect(() => {
    if (startedAtMs === null) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startedAtMs]);

  if (startedAtMs === null) return 0;
  return Math.max(0, Math.floor((now - startedAtMs) / 1000));
}
