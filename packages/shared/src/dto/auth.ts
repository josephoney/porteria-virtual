import type { MembershipRole } from '../enums/index.js';

export interface LoginRequest {
  email: string;
  password: string;
  communitySlug?: string;
}

export interface AuthUserSummary {
  id: string;
  /** Persona dueña de la cuenta; el perfil del guardia se pide y edita por este id. */
  personId?: string;
  email: string;
  name: string;
  isPlatformAdmin: boolean;
  /**
   * A `people.first_name` o `last_name` les falta contenido. `name` cae al
   * correo cuando pasa esto, así que la app usa este flag para pedir el
   * nombre en el primer ingreso del guardia.
   */
  nameMissing?: boolean;
}

export interface MembershipSummary {
  id: string;
  role: MembershipRole;
  organizationId: string;
  communityId: string | null;
  unitId: string | null;
  locationUnitId: string | null;
  defaultAccessPointId: string | null;
  /** Nombre legible de la comunidad; la app lo muestra en el home. */
  communityName?: string | null;
  /** Nombre legible de la unidad o vivienda asociada a la membresía. */
  unitName?: string | null;
}

export interface LoginSuccessResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserSummary;
  activeMembership: MembershipSummary;
}

export interface LoginContextSelectionResponse {
  requiresContextSelection: true;
  memberships: MembershipSummary[];
  selectionToken: string;
}

export type LoginResponse = LoginSuccessResponse | LoginContextSelectionResponse;

export interface ContextSwitchRequest {
  membershipId: string;
  refreshToken?: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserSummary;
  activeMembership: MembershipSummary;
}
