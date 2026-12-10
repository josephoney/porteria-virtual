import { isPermanentPass } from '@porteria/shared';

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const shortDateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const weekdayFormatter = new Intl.DateTimeFormat('es-AR', { weekday: 'long' });

const dayMonthFormatter = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'long',
});

export function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatDate(value: string | Date): string {
  return dateFormatter.format(toDate(value));
}

export function formatTime(value: string | Date): string {
  return timeFormatter.format(toDate(value));
}

export function formatDateTime(value: string | Date): string {
  const date = toDate(value);
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date)}`;
}

/** Día y fecha del Inicio: "miércoles 10 de diciembre". */
export function formatDayLabel(value: string | Date): string {
  const date = toDate(value);
  return `${weekdayFormatter.format(date)} ${dayMonthFormatter.format(date)}`;
}

/** Fecha numérica corta (10/12/26) para la vigencia del pase. */
export function formatDateShort(value: string | Date): string {
  return shortDateFormatter.format(toDate(value));
}

/**
 * Vigencia en dos líneas —inicio y fin— porque una sola línea con flecha se
 * leía de corrido en la puerta. El formato es DD/MM/AA · HH:MM.
 */
export function formatValidityLines(from: string | Date, until: string | Date): string[] {
  return [
    `Desde ${formatDateShort(from)} · ${formatTime(from)}`,
    isPermanentPass(until)
      ? 'Sin fecha de fin'
      : `Hasta ${formatDateShort(until)} · ${formatTime(until)}`,
  ];
}

/** La misma vigencia en una línea, para donde no cabe el detalle en dos. */
export function formatValidity(from: string | Date, until: string | Date): string {
  const start = `${formatDateShort(from)} · ${formatTime(from)}`;
  if (isPermanentPass(until)) return `${start} → sin fecha de fin`;
  return `${start} → ${formatDateShort(until)} · ${formatTime(until)}`;
}

/** Duración legible para un turno: segundos, minutos u horas y minutos. */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours} h ${minutes} min`;
  if (minutes > 0) return `${minutes} min`;
  return `${total} s`;
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'active':
      return 'Activo';
    case 'used':
      return 'Usado';
    case 'revoked':
      return 'Revocado';
    case 'expired':
      return 'Expirado';
    default:
      return status;
  }
}

export function presenceLabel(presence: string): string {
  return presence === 'inside' ? 'Dentro' : 'Fuera';
}

/** Tipo de punto de acceso en palabras: `door` es la puerta peatonal. */
export function accessPointTypeLabel(type: string): string {
  switch (type) {
    case 'door':
      return 'Puerta';
    case 'gate':
      return 'Portón';
    case 'turnstile':
      return 'Torniquete';
    default:
      return type;
  }
}

/** Sentido del acceso: hacia dónde se registra el paso en esa puerta. */
export function directionLabel(direction: string): string {
  switch (direction) {
    case 'entry':
      return 'Solo entrada';
    case 'exit':
      return 'Solo salida';
    case 'both':
      return 'Entrada y salida';
    default:
      return direction;
  }
}

export function roleLabel(role: string): string {
  switch (role) {
    case 'owner':
      return 'Propietario';
    case 'tenant':
      return 'Inquilino';
    case 'resident':
      return 'Residente';
    case 'guard':
      return 'Guardia';
    case 'operator':
      return 'Operador';
    case 'community_admin':
      return 'Administrador de comunidad';
    case 'org_admin':
      return 'Administrador de organización';
    default:
      return role;
  }
}

export function initials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}
