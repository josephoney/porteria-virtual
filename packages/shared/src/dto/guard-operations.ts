import type { GuardShiftHistoryItem } from './guard-shifts.js';

/** Fila del roster diario de un acceso. No incluye datos sensibles del perfil. */
export interface GuardRosterItem {
  personId: string;
  personName: string;
  documentNumber: string | null;
  phone: string | null;
  email: string | null;
  /** Asignado al acceso (puesto de trabajo). */
  assigned: boolean;
  /** Tiene un turno abierto ahora. */
  onShift: boolean;
  /** Ese turno abierto está en este acceso. */
  atThisAccess: boolean;
  /** Entrada del turno/segmento que se muestra. */
  startedAt: string | null;
  /** Salida, si el turno ya se cerró hoy. */
  endedAt: string | null;
  shiftId: string | null;
  /** Nombre del otro acceso cuando el turno está allí. */
  otherAccessName: string | null;
}

export interface GuardRosterResponse {
  accessPointId: string;
  accessPointName: string;
  date: string;
  items: GuardRosterItem[];
}

export interface GuardProfile {
  personId: string;
  firstName: string;
  lastName: string;
  documentType: string | null;
  documentNumber: string | null;
  phone: string | null;
  email: string | null;
  bloodType: string | null;
  supervisorName: string | null;
  supervisorPhone: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  updatedAt: string | null;
}

export interface GuardDetail {
  profile: GuardProfile;
  assignedAccessPointId: string | null;
  assignedAccessPointName: string | null;
  shiftsToday: GuardShiftHistoryItem[];
}

export interface UpdateGuardProfileDto {
  /** Nombre y apellido viven en `people`: el primer ingreso del guardia los pide aquí. */
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  bloodType?: string | null;
  supervisorName?: string | null;
  supervisorPhone?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
}
