/** Los dos modos del campo: un día del calendario o una hora del día. */
export type PickerMode = 'date' | 'time';

/**
 * Contrato compartido por la versión nativa y la web.
 *
 * Vive aparte porque cada plataforma resuelve el módulo con su propio archivo
 * (`date-time-field.tsx` y `date-time-field.web.tsx`). Las dos tienen que
 * aceptar exactamente las mismas props o la pantalla que lo usa deja de
 * compilar en una de las dos.
 */
export interface DateTimeFieldProps {
  label: string;
  value: Date | null;
  mode: PickerMode;
  onChange: (date: Date) => void;
  onClear?: () => void;
  disabled?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
  placeholder?: string;
}
