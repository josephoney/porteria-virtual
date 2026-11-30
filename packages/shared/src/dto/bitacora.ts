import type {
  BitacoraEntryType,
  BitacoraResult,
  BitacoraSource,
  PassType,
} from '../enums/index.js';

export interface BitacoraEntryDto {
  id: string;
  communityId: string;
  /** Nombre de la comunidad, para mostrar la bitácora global o multi-comunidad. */
  communityName: string | null;
  accessPointId: string;
  accessPointName: string;
  destinationLocationUnitId: string | null;
  destinationPath: string | null;
  authorizedByPersonId: string | null;
  authorizedByName: string | null;
  /** Unidad de residencia de quien autorizó (snapshot o resuelta en lectura). */
  authorizedByUnitPath: string | null;
  authorizedByDocument: string | null;
  authorizedByPhone: string | null;
  authorizedByEmail: string | null;
  shiftId: string | null;
  type: BitacoraEntryType;
  /** Resultado legible derivado del tipo y del motivo. */
  result: BitacoraResult;
  source: BitacoraSource;
  /** Quién operó la portería (actor del evento); ausente en eventos de sistema. */
  guardPersonId: string | null;
  guardName: string | null;
  authorName: string | null;
  passId: string | null;
  passScanId: string | null;
  summary: string;
  details: Record<string, unknown>;
  commentCount: number;
  /** Novedades escritas por el guardia al crear el registro (0 o 1). */
  newsCount: number;
  /** Fotos del escaneo asociado. */
  photoCount: number;
  /** Tipo de pase del movimiento (solo en el detalle). */
  passType?: PassType | null;
  /** Usos consumidos del pase al momento del movimiento (solo en el detalle). */
  passUsage?: { used: number; max: number } | null;
  /** Días y ventana horaria del pase, sin el conteo de usos (solo en el detalle). */
  passWindow?: string | null;
  /** Duración del uso en segundos; nulo si no hay salida o no aplica. */
  passDurationSeconds?: number | null;
  /** True when the visitor never left and the pass window already ended. */
  missingExitAlert: boolean;
  createdAt: string;
}

export interface BitacoraCommentDto {
  id: string;
  authorName: string | null;
  body: string;
  createdAt: string;
}

export interface BitacoraEntryDetailDto extends BitacoraEntryDto {
  comments: BitacoraCommentDto[];
  /**
   * Consentimiento registrado en el pase de esta entrada. Nulo cuando la
   * entrada no pertenece a un pase o el pase no lo tiene registrado.
   */
  consent?: {
    acceptedAt: string | null;
    mode: string | null;
    policyVersion: string | null;
  } | null;
  /**
   * Alerta de salida pendiente abierta para el pase de esta entrada. El detalle
   * permite cerrarla a mano con un motivo; null cuando no hay alerta abierta.
   */
  alertId?: string | null;
}

export interface CreateBitacoraEntryDto {
  accessPointId: string;
  summary: string;
  details?: Record<string, unknown>;
}

export interface CreateBitacoraCommentDto {
  body: string;
}

export interface BitacoraListResponse {
  items: BitacoraEntryDto[];
  page: number;
  pageSize: number;
  total: number;
}
