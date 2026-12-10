import { useEffect, useState } from 'react';

/**
 * Alto visible real de la ventana, en CSS px, o `null` fuera del navegador.
 *
 * En el teléfono, cuando se abre el teclado, el navegador NO reduce el alto del
 * documento: sólo achica `visualViewport`. Como el `ScrollView` de la pantalla
 * sigue midiendo el alto viejo, el campo enfocado queda debajo del teclado y
 * hay que desplazarse a mano para encontrar el siguiente campo.
 *
 * Con este alto la pantalla se encoge a lo que de verdad se ve, y el navegador
 * (o el propio `ScrollView`) deja el campo enfocado a la vista sin que la
 * persona tenga que buscar la contraseña.
 *
 * `null` en iOS/Android nativos: allí el teclado se resuelve con
 * `KeyboardAvoidingView` y el viewport del sistema.
 */
export function useVisualViewportHeight(): number | null {
  const [height, setHeight] = useState<number | null>(readHeight);

  useEffect(() => {
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;
    if (!viewport) return;

    // El teclado avisa por `resize`; el `scroll` cubre el paneo de Safari.
    const update = () => setHeight(readHeight());
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);

  return height;
}

function readHeight(): number | null {
  if (typeof window === 'undefined') return null;
  const viewport = window.visualViewport;
  if (!viewport) return null;
  // Sin redondear, cada frame del teclado re-renderiza por fracciones de píxel.
  return Math.round(viewport.height);
}
