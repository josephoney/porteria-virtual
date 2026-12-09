import { Alert } from 'react-native';

/**
 * Confirmación de una acción que no se puede deshacer (cerrar turno, revocar un
 * pase, cerrar sesión).
 *
 * El botón dice el verbo de la acción y nunca "Sí" o "Aceptar": una persona que
 * no leyó el mensaje igual entiende qué va a pasar con solo mirar el botón. La
 * salida siempre se llama "Cancelar" y no ejecuta nada.
 */
export function confirmDestructive(input: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  cancelLabel?: string;
}): void {
  Alert.alert(input.title, input.message, [
    { text: input.cancelLabel ?? 'Cancelar', style: 'cancel' },
    { text: input.confirmLabel, style: 'destructive', onPress: input.onConfirm },
  ]);
}
