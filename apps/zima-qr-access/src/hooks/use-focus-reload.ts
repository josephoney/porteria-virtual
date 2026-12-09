import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

/**
 * Vuelve a ejecutar `run` cada vez que la pantalla recibe el foco.
 *
 * Es lo que hace que una pestaña muestre datos frescos al volver a ella: el
 * turno se cierra en otro dispositivo, un pase se usa mientras la app está en
 * segundo plano, y sin esto la pestaña se queda con lo que vio la primera vez.
 *
 * Con `everyMs` la pantalla además se refresca sola mientras está en foco, y
 * usa `silentRun` para ese refresco: sin él la lista parpadearía con un estado
 * de carga cada vez que el temporizador se cumple.
 */
export function useFocusReload(
  run: () => void | Promise<void>,
  { everyMs, silentRun }: { everyMs?: number; silentRun?: () => void | Promise<void> } = {},
): void {
  useFocusEffect(
    useCallback(() => {
      void run();
      if (!everyMs || !silentRun) return undefined;
      const timer = setInterval(() => void silentRun(), everyMs);
      return () => clearInterval(timer);
    }, [run, everyMs, silentRun]),
  );
}
