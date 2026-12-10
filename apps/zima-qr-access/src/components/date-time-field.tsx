import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';

import { Button, ui } from '@/components/ui';
import type { DateTimeFieldProps } from '@/components/date-time-field.types';
import { colors, radius, spacing, typography } from '@/theme';

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function formatDate(date: Date) {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function formatTime(date: Date) {
  const hours = date.getHours();
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${pad(date.getMinutes())} ${suffix}`;
}

/**
 * Campo de fecha u hora nativo.
 *
 * Android abre el diálogo del sistema; iOS muestra un spinner dentro de una
 * hoja porque el componente no se cierra solo ahí. En web este archivo no se
 * usa: Metro resuelve `date-time-field.web.tsx`, que dibuja los controles
 * nativos del navegador.
 */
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
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(value ?? new Date());

  function openPicker() {
    setDraft(value ?? new Date());
    setOpen(true);
  }

  function handleChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') {
      setOpen(false);
      if (event.type === 'set' && selected) onChange(selected);
      return;
    }
    if (event.type === 'set' && selected) setDraft(selected);
  }

  const shown = value
    ? mode === 'date'
      ? formatDate(value)
      : formatTime(value)
    : (placeholder ?? (mode === 'date' ? 'Elegir fecha' : 'Elegir hora'));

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
      <Pressable
        disabled={disabled}
        onPress={openPicker}
        style={[styles.input, disabled && styles.inputDisabled]}
      >
        <Text style={value ? styles.inputText : styles.inputPlaceholder}>{shown}</Text>
      </Pressable>

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={draft}
          mode={mode}
          display="default"
          is24Hour={false}
          minimumDate={mode === 'date' ? minimumDate : undefined}
          maximumDate={mode === 'date' ? maximumDate : undefined}
          onChange={handleChange}
        />
      ) : null}

      {open && Platform.OS === 'ios' ? (
        <Modal transparent animationType="fade" visible onRequestClose={() => setOpen(false)}>
          <View style={styles.overlay}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
            <View style={styles.sheet}>
              <Text style={ui.sectionTitle}>{label}</Text>
              <DateTimePicker
                value={draft}
                mode={mode}
                display="spinner"
                is24Hour={false}
                minimumDate={mode === 'date' ? minimumDate : undefined}
                maximumDate={mode === 'date' ? maximumDate : undefined}
                themeVariant="dark"
                onChange={handleChange}
              />
              <Button
                label="Listo"
                onPress={() => {
                  onChange(draft);
                  setOpen(false);
                }}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
    minHeight: 50,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: spacing.md,
  },
  inputDisabled: {
    opacity: 0.5,
  },
  inputText: {
    color: colors.text,
    fontSize: typography.body,
  },
  inputPlaceholder: {
    color: colors.textMuted,
    fontSize: typography.body,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  sheet: {
    gap: spacing.md,
    padding: spacing.lg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: colors.surface,
  },
});
