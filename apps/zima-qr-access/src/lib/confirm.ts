import { Alert } from 'react-native';

import type { ConfirmActionInput } from './confirm.types';

/**
 * `react-native-web` implementa `Alert` como un método vacío
 * (`class Alert { static alert() {} }`): en el navegador no aparece nada y la
 * acción confirmada nunca se ejecuta. Por eso el módulo tiene dos
 * implementaciones y esta —la nativa— usa el diálogo del sistema.
 */

/** Pregunta y resuelve `true` sólo si la persona eligió el verbo de la acción. */
export function confirmAction(input: ConfirmActionInput): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      input.title,
      input.message,
      [
        {
          text: input.cancelLabel ?? 'Cancelar',
          style: 'cancel',
          onPress: () => resolve(false),
        },
        { text: input.confirmLabel, style: 'destructive', onPress: () => resolve(true) },
      ],
      // Android puede cerrar el diálogo tocando fuera: eso también es "no".
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/**
 * Confirmación de una acción que no se puede deshacer (cerrar turno, revocar un
 * pase, cerrar sesión).
 *
 * El botón dice el verbo de la acción y nunca "Sí" o "Aceptar": una persona que
 * no leyó el mensaje igual entiende qué va a pasar con solo mirar el botón. La
 * salida siempre se llama "Cancelar" y no ejecuta nada.
 */
export function confirmDestructive(input: ConfirmActionInput & { onConfirm: () => void }): void {
  void confirmAction(input).then((confirmed) => {
    if (confirmed) input.onConfirm();
  });
}

/** Aviso de una sola salida: un error, o que algo terminó bien. */
export function notify(title: string, message?: string): void {
  Alert.alert(title, message, [{ text: 'Entendido' }]);
}
