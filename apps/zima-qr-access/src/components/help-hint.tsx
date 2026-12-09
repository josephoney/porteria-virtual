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
import { colors, radius, spacing } from '@/theme';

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
 */
export function HelpHint({ text, label }: { text: string; label?: string }) {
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
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} />
          <View style={styles.sheet} accessibilityViewIsModal>
            {label ? <Text style={ui.sectionTitle}>{label}</Text> : null}
            <Text style={ui.body}>{text}</Text>
            <Button label="Entendido" onPress={close} />
          </View>
        </View>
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
}: {
  title: string;
  help: string;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <View style={styles.titleRow}>
      {/* flexShrink: un título largo se parte en dos líneas y el "?" no se sale. */}
      <Text style={[{ flexShrink: 1 }, style ?? ui.sectionTitle]}>{title}</Text>
      <HelpHint text={help} label={title} />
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
