/**
 * Los mensajes de error del API son parte del contrato v1 congelado y llegan en
 * inglés (`docs/api-v1-contract.md`, spec `jwt-auth`). La interfaz los traduce
 * aquí en lugar de alterar la respuesta del servidor, igual que hace la app
 * Zima en `src/lib/errors.ts`.
 */
const MESSAGES: Record<string, string> = {
  'Invalid email or password': 'Email o contraseña incorrectos.',
  'Session expired': 'La sesión expiró. Inicia sesión de nuevo.',
  'Validation error': 'Los datos enviados no son válidos. Revisa e inténtalo de nuevo.',
};

export function localizeApiMessage(message: string): string {
  return MESSAGES[message] ?? message;
}
