import { useCallback, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
  type ViewInstance,
} from 'react-native';

import { ui } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme';

/** Separación entre el "?" y el globo, y margen mínimo contra los bordes. */
const GAP = 6;
const GUTTER = 12;
const MAX_WIDTH = 288;

type Anchor = { x: number; y: number; width: number; height: number };

/**
 * Ícono "?" que abre la explicación de un campo o de una tarjeta.
 *
 * Los textos de ayuda vivían como párrafos fijos entre los campos y competían
 * con ellos: en una pantalla de formulario el residente leía explicaciones
 * antes de llegar al campo que tenía que llenar. Aquí la explicación sigue
 * disponible con un toque, pero deja de ocupar lugar.
 *
 * La ayuda es un globo anclado al "?" —se abre al lado del ícono, el resto de
 * la pantalla no se oscurece y se cierra al tocar cualquier otra parte—, no una
 * ventana centrada: leer dos líneas no debería tapar el formulario ni costar un
 * botón "Entendido" de más.
 *
 * Los mensajes de error y los avisos que dependen del estado de la pantalla NO
 * van acá: esos tienen que verse sin tocar nada.
 */
export function HelpHint({ text, label }: { text: string; label?: string }) {
  const iconRef = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  // La altura del globo depende del texto, así que se mide al dibujarlo para
  // decidir si va abajo o arriba del ícono.
  const [cardHeight, setCardHeight] = useState(0);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const open = useCallback(() => {
    iconRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
    });
  }, []);

  const close = useCallback(() => {
    setAnchor(null);
    setCardHeight(0);
  }, []);

  const cardWidth = Math.min(MAX_WIDTH, screenWidth - GUTTER * 2);

  let top = 0;
  let left = GUTTER;
  if (anchor) {
    const below = anchor.y + anchor.height + GAP;
    const above = anchor.y - GAP - cardHeight;
    const fitsBelow = below + cardHeight <= screenHeight - GUTTER;
    // Si el ícono está cerca del borde inferior, el globo sube. Cuando no cabe
    // ni arriba ni abajo (texto largo en pantalla chica) queda pegado al borde
    // superior y el resto se recorta contra el borde de la pantalla.
    const preferred = !fitsBelow && above >= GUTTER ? above : below;
    const limit = Math.max(GUTTER, screenHeight - GUTTER - cardHeight);
    top = Math.max(GUTTER, Math.min(preferred, limit));
    const centered = anchor.x + anchor.width / 2 - cardWidth / 2;
    left = Math.max(GUTTER, Math.min(centered, screenWidth - cardWidth - GUTTER));
  }

  return (
    <>
      <View ref={iconRef} collapsable={false}>
        <Pressable
          onPress={open}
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
      </View>

      <Modal visible={anchor !== null} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.overlay}>
          {/* Toda la pantalla es la salida: un toque fuera del globo lo cierra,
              sin oscurecer lo que hay detrás. */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Cerrar ayuda"
          />
          <View
            style={[styles.card, { top, left, width: cardWidth }]}
            onLayout={(event) => {
              const height = event.nativeEvent.layout.height;
              if (height !== cardHeight) setCardHeight(height);
            }}
            // Un solo elemento para el lector de pantalla: lee etiqueta y
            // texto de corrido, y el gesto de "escape" lo cierra.
            accessible
            accessibilityViewIsModal
            accessibilityLabel={label ? `${label}. ${text}` : text}
            onAccessibilityEscape={close}
          >
            {label ? <Text style={styles.cardTitle}>{label}</Text> : null}
            <Text style={styles.cardText}>{text}</Text>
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
  overlay: {
    flex: 1,
  },
  card: {
    position: 'absolute',
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    // El globo flota: sin sombra se confunde con el formulario de atrás.
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  cardTitle: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: '700',
  },
  cardText: {
    color: colors.text,
    fontSize: typography.small,
    lineHeight: 20,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
