/**
 * Forma común de las confirmaciones, compartida por la implementación nativa y
 * la web. Vive aparte porque cada plataforma resuelve el módulo `confirm` con
 * su propio archivo y ambas tienen que exportar la misma API.
 */
export interface ConfirmActionInput {
  title: string;
  message: string;
  /** El verbo de la acción ("Cerrar sesión"), nunca "Sí" ni "Aceptar". */
  confirmLabel: string;
  cancelLabel?: string;
}
