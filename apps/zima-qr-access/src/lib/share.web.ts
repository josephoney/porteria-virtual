import * as Clipboard from 'expo-clipboard';

import { notify } from './confirm';
import type { ShareTextInput } from './share.types';

/**
 * Comparte el pase desde el navegador.
 *
 * `react-native-web` no implementa `Share` y el botón contestaba "Share is not
 * supported in this browser". El sustituto es la Web Share API, que en el
 * teléfono abre WhatsApp, correo y demás; en escritorio, o cuando el navegador
 * no la expone, se copia el texto al portapapeles y se avisa.
 *
 * `navigator.share` sólo existe en contexto seguro (HTTPS o localhost), así que
 * el camino del portapapeles no es raro: es el que corre en la LAN de pruebas.
 */
export async function shareText(input: ShareTextInput): Promise<void> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: input.title, text: input.message });
      return;
    } catch (error) {
      // Cerrar la hoja de compartir no es un error: no se avisa nada.
      if (error instanceof Error && error.name === 'AbortError') return;
    }
  }

  if (await copyToClipboard(input.message)) {
    notify('Link copiado', 'Pégalo en WhatsApp, en un correo o donde quieras enviarlo.');
    return;
  }

  notify('No pudimos compartir', input.message);
}

/** Portapapeles moderno y, si el navegador lo bloquea, el truco del textarea. */
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    // `navigator.clipboard` exige contexto seguro; sin HTTPS se intenta abajo.
  }

  if (typeof document === 'undefined') return false;

  try {
    const field = document.createElement('textarea');
    field.value = text;
    // Fuera de la vista pero enfocable: `execCommand` necesita selección real.
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(field);
    return copied;
  } catch {
    return false;
  }
}
