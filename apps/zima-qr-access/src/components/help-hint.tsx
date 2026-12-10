import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { Button, ui } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * Ícono "?" que abre la explicación de un campo o de una tarjeta.
 *
 * Los textos de ayuda vivían como párrafos fijos entre los campos y competían
 * con ellos: en una pantalla de formulario el residente leía explicaciones
 * antes de llegar al campo que tenía que llenar. Aquí la explicación sigue
 * disponible con un toque, pero deja de ocupar lugar.
 *
 * Los mensajes de error y los avisos que dependen del estado de la pantalla NO
 * van acá: esos tienen que verse sin tocar nada.
 *
 * `compact` cambia la presentación, no el contenido: una ventana chica sin
 * botón que se cierra al tocar fuera. Dentro de un bloque denso —las opciones
 * avanzadas del pase— una hoja con "Entendido" es un paso de más para leer dos
 * líneas, y el botón competía con los controles del formulario.
 */
export function HelpHint({
  text,
  label,
  compact = false,
}: {
  text: string;
  label?: string;
  /** Ventana chica, sin botón, que se cierra al tocar fuera. */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        // El ícono mide 28; el área táctil llega a 52 para el mínimo de 48.
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={label ? `Ayuda: ${label}` : 'Ayuda'}
        style={({ pressed }) => [styles.icon, pressed && styles.iconPressed]}
      >
        <Text style={styles.iconText} allowFontScaling={false}>
          ?
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        {compact ? (
          <View style={styles.popoverBackdrop}>
            {/* Único gesto de cierre, además del botón de atrás del sistema. */}
            <Pressable style={StyleSheet.absoluteFill} onPress={close} />
            <View
              style={styles.popover}
              // Un solo elemento para el lector de pantalla: lee etiqueta y
              // texto de corrido, y el gesto de "escape" lo cierra.
              accessible
              accessibilityViewIsModal
              accessibilityLabel={label ? `${label}. ${text}` : text}
              onAccessibilityEscape={close}
            >
              {label ? <Text style={styles.popoverTitle}>{label}</Text> : null}
              <Text style={styles.popoverText}>{text}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.backdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={close} />
            <View style={styles.sheet} accessibilityViewIsModal>
              {label ? <Text style={ui.sectionTitle}>{label}</Text> : null}
              <Text style={ui.body}>{text}</Text>
              <Button label="Entendido" onPress={close} />
            </View>
          </View>
        )}
      </Modal>
    </>
  );
}

/**
 * Título de tarjeta o de sección con su ayuda al lado.
 *
 * Evita repetir el `View` en fila en cada pantalla y deja el "?" pegado al
 * texto que explica, no suelto en la esquina.
 */
export function HelpTitle({
  title,
  help,
  style,
  compact,
}: {
  title: string;
  help: string;
  style?: StyleProp<TextStyle>;
  compact?: boolean;
}) {
  return (
    <View style={styles.titleRow}>
      {/* flexShrink: un título largo se parte en dos líneas y el "?" no se sale. */}
      <Text style={[{ flexShrink: 1 }, style ?? ui.sectionTitle]}>{title}</Text>
      <HelpHint text={help} label={title} compact={compact} />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
  },
  iconPressed: {
    opacity: 0.7,
  },
  iconText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  popoverBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    // Más suave que la hoja: la pantalla de fondo se sigue reconociendo.
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  popover: {
    width: '100%',
    maxWidth: 320,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  popoverTitle: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: '700',
  },
  popoverText: {
    color: colors.text,
    fontSize: typography.small,
    lineHeight: 20,
  },
  sheet: {
    gap: spacing.md,
    padding: spacing.lg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
