import { Pressable, Text, View } from 'react-native';

import type { DateTimeFieldProps, PickerMode } from '@/components/date-time-field.types';
import { ui } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * Campo de fecha u hora para el navegador.
 *
 * `@react-native-community/datetimepicker` no tiene implementación web: en el
 * PWA el toque no abría nada y la fecha se quedaba en el valor por defecto.
 * Aquí se usan los controles nativos del navegador (`<input type="date">` y
 * `<input type="time">`), que abren el selector del sistema también en el
 * teléfono y respetan `min`/`max`.
 */

function pad(value: number) {
  return String(value).padStart(2, '0');
}

/** Formato que espera el control: `2026-12-08` o `09:30`. */
function toInputValue(date: Date, mode: PickerMode) {
  if (mode === 'date') {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * El control devuelve sólo la parte que se editó. La otra se conserva: cambiar
 * el día no debe reiniciar la hora ya elegida, ni al revés.
 */
function fromInputValue(text: string, mode: PickerMode, current: Date | null): Date | null {
  const base = current ?? new Date();

  if (mode === 'date') {
    const [year, month, day] = text.split('-').map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day, base.getHours(), base.getMinutes(), 0, 0);
  }

  const [hours, minutes] = text.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes, 0, 0);
}

export function DateTimeField({
  label,
  value,
  mode,
  onChange,
  onClear,
  disabled,
  minimumDate,
  maximumDate,
  placeholder,
}: DateTimeFieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldHeader}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {onClear && value ? (
          <Pressable onPress={onClear} hitSlop={8}>
            <Text style={ui.link}>Quitar</Text>
          </Pressable>
        ) : null}
      </View>

      <input
        type={mode}
        value={value ? toInputValue(value, mode) : ''}
        min={minimumDate ? toInputValue(minimumDate, mode) : undefined}
        max={maximumDate ? toInputValue(maximumDate, mode) : undefined}
        disabled={disabled}
        aria-label={label}
        title={placeholder}
        onChange={(event) => {
          const next = fromInputValue(event.target.value, mode, value);
          if (next) onChange(next);
          // Vaciar el campo sólo borra cuando la pantalla admite "sin fecha".
          else if (onClear) onClear();
        }}
        style={{
          ...styles.input,
          ...(disabled ? styles.inputDisabled : null),
          color: value ? colors.text : colors.textMuted,
        }}
      />
    </View>
  );
}

const styles = {
  field: {
    gap: spacing.xs,
  },
  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    color: colors.textMuted,
    fontSize: typography.small,
    fontWeight: '600',
  },
  input: {
    // Mismo borde y mismo alto que los campos de texto de la app.
    boxSizing: 'border-box',
    width: '100%',
    minHeight: 50,
    padding: `0 ${spacing.md}px`,
    border: `1px solid ${colors.border}`,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    // El control no hereda la tipografía de la app: sin esto Chrome dibuja la
    // fecha con su fuente por defecto (serif) y el campo desentona. Es la misma
    // pila que react-native-web aplica al texto.
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    fontSize: typography.body,
    // Le pide al navegador los iconos del selector en claro sobre oscuro.
    colorScheme: 'dark',
  },
  inputDisabled: {
    opacity: 0.5,
  },
} as const;
