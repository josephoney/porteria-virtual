import type { PassStatus, PresenceState } from '../enums/index.js';

/**
 * Tono del badge de estado. El mismo en la app y en el dashboard para que
 * «Activo» sea verde en todas partes.
 */
export type PassStatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function passStatusTone(status: PassStatus): PassStatusTone {
  switch (status) {
    case 'active':
      return 'success';
    case 'revoked':
      return 'danger';
    case 'used':
    case 'expired':
      return 'neutral';
    default:
      return 'neutral';
  }
}

/**
 * Segundo badge de un pase activo: pausado, dentro o fuera. Devuelve `null`
 * cuando el pase ya no está activo, porque el estado principal lo cubre.
 */
export function passStateBadge(input: {
  status: PassStatus;
  presenceState: PresenceState;
  qrPausedAt?: Date | string | null;
}): { label: string; tone: PassStatusTone } | null {
  if (input.status !== 'active') return null;
  if (input.qrPausedAt) return { label: 'Pausado', tone: 'danger' };
  if (input.presenceState === 'inside') return { label: 'Dentro', tone: 'warning' };
  return { label: 'Fuera', tone: 'neutral' };
}
