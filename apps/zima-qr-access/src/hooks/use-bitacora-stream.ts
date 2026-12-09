import { fetch as streamingFetch } from 'expo/fetch';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { API_URL } from '@/config';

/** Endpoint que empuja cada movimiento nuevo de la bitácora. */
const STREAM_PATH = '/api/bitacora/stream';

/** Espera antes de reconectar cuando el stream se corta. */
const RECONNECT_DELAY_MS = 3_000;

export interface BitacoraStreamEvent {
  communityId: string;
  entryId: string;
  type: string;
  createdAt: string;
}

interface BitacoraStreamOptions {
  /** La actividad solo existe mientras hay un turno abierto. */
  enabled: boolean;
  token: string | null;
  communityId?: string | null;
  onEntry: (event: BitacoraStreamEvent) => void;
  /** El stream respondió 401: hay que renovar la sesión antes de reintentar. */
  onUnauthorized?: () => void;
}

/**
 * Escucha el stream de la bitácora y avisa por cada movimiento nuevo.
 *
 * Es el mismo canal que usa el panel del admin: el servidor empuja el aviso en
 * cuanto la fila entra en la base, así que la actividad se ve al instante en
 * vez de esperar al siguiente sondeo.
 *
 * `EventSource` no existe en React Native y además no puede enviar el header de
 * autorización, así que el stream se lee con `expo/fetch` —el único que expone
 * `response.body`— y los frames se separan a mano. El socket vive solo mientras
 * la pestaña está visible y se reconecta solo cuando se cae.
 */
export function useBitacoraStream({
  enabled,
  token,
  communityId,
  onEntry,
  onUnauthorized,
}: BitacoraStreamOptions): void {
  // Los callbacks viven en refs: un handler nuevo en cada render no debe tirar
  // la conexión abajo para volver a levantarla.
  const handler = useRef(onEntry);
  const unauthorized = useRef(onUnauthorized);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    handler.current = onEntry;
    unauthorized.current = onUnauthorized;
  }, [onEntry, onUnauthorized]);

  // En segundo plano el socket no aporta nada y el sistema lo cierra igual: se
  // corta al salir de la pestaña y se retoma al volver.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    if (!enabled || !focused || !token) return;

    let cancelled = false;
    let controller: AbortController | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let buffer = '';

    async function connect() {
      if (cancelled) return;
      controller = new AbortController();
      try {
        const query = communityId ? `?communityId=${encodeURIComponent(communityId)}` : '';
        const response = await streamingFetch(`${API_URL}${STREAM_PATH}${query}`, {
          headers: { Accept: 'text/event-stream', Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        // Reintentar con el mismo token vencido sería un bucle de 401: se pide
        // uno nuevo y el cambio de token vuelve a montar el stream.
        if (response.status === 401) {
          unauthorized.current?.();
          return;
        }
        if (!response.ok || !response.body) throw new Error('stream_unavailable');

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // Los frames terminan en línea en blanco; lo que sobra queda en el
          // buffer para el próximo trozo.
          let end = buffer.indexOf('\n\n');
          while (end !== -1) {
            const frame = buffer.slice(0, end);
            buffer = buffer.slice(end + 2);
            end = buffer.indexOf('\n\n');

            const name = frame
              .split('\n')
              .find((line) => line.startsWith('event:'))
              ?.slice(6)
              .trim();
            if (name !== 'entry') continue;

            const data = frame
              .split('\n')
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trim())
              .join('');
            if (!data) continue;

            try {
              handler.current(JSON.parse(data) as BitacoraStreamEvent);
            } catch {
              // Un frame malformado no justifica tirar la conexión abajo.
            }
          }
        }
      } catch {
        // Red caída o servidor reiniciado: el reintento de abajo lo cubre.
      }

      if (cancelled) return;
      retry = setTimeout(() => void connect(), RECONNECT_DELAY_MS);
    }

    void connect();

    return () => {
      cancelled = true;
      if (retry) clearTimeout(retry);
      controller?.abort();
    };
  }, [communityId, enabled, focused, token]);
}
