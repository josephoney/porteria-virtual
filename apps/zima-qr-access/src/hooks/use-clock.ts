import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const MINUTE_MS = 60 * 1000;

/**
 * Hora del dispositivo que avanza sola al cambiar el minuto.
 *
 * La tarjeta de Inicio no muestra segundos: despertar justo en el borde del
 * minuto evita que la hora quede uno atrás, y al volver del segundo plano se
 * corrige de inmediato sin esperar al temporizador.
 */
export function useClock(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const current = new Date();
      setNow(current);
      timer = setTimeout(tick, MINUTE_MS - (current.getTime() % MINUTE_MS) + 50);
    };

    tick();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return now;
}
