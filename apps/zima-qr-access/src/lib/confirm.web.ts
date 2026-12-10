import type { ConfirmActionInput } from './confirm.types';

/**
 * Misma API que `confirm.ts`, resuelta por Metro en el navegador.
 *
 * `react-native-web` deja `Alert.alert` con el cuerpo vacío: en la web el
 * diálogo del sistema no existe. El sustituto nativo del navegador es
 * `window.confirm`, que bloquea y devuelve `true`/`false`, así que la promesa
 * se resuelve en el acto.
 *
 * Límite conocido: el diálogo del navegador no permite cambiar el texto de los
 * botones, sólo muestra "Aceptar" y "Cancelar". Por eso el título y el mensaje
 * tienen que decir por sí solos qué se va a hacer, sin depender de la etiqueta
 * del botón.
 */

const canDialogue = () => typeof window !== 'undefined' && typeof window.confirm === 'function';

export function confirmAction(input: ConfirmActionInput): Promise<boolean> {
  if (!canDialogue()) return Promise.resolve(false);

  const accepted = window.confirm(`${input.title}\n\n${input.message}`);
  return Promise.resolve(accepted);
}

export function confirmDestructive(input: ConfirmActionInput & { onConfirm: () => void }): void {
  void confirmAction(input).then((confirmed) => {
    if (confirmed) input.onConfirm();
  });
}

export function notify(title: string, message?: string): void {
  if (typeof window === 'undefined' || typeof window.alert !== 'function') return;
  window.alert(message ? `${title}\n\n${message}` : title);
}
