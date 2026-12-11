const INVITATION_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  accepted: 'Aceptada',
  revoked: 'Cancelada',
  expired: 'Vencida',
};

export function invitationStatusLabel(status: string): string {
  return INVITATION_STATUS_LABELS[status] ?? status;
}

/**
 * Mismo criterio que el resto de las tablas: verde para lo concedido, ámbar para
 * lo pendiente y gris para lo que ya no sirve (cancelada o vencida).
 */
export function invitationStatusVariant(status: string): 'success' | 'warning' | 'secondary' {
  if (status === 'accepted') return 'success';
  if (status === 'pending') return 'warning';
  return 'secondary';
}
