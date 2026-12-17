import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from 'react-native';
// SafeAreaView from react-native is deprecated: the replacement lives in this
// package and also works on Android, where the core one is a no-op.
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, layout, radius, spacing, typography } from '@/theme';

export function Screen({
  children,
  scroll = true,
  topPadding,
}: {
  children: ReactNode;
  scroll?: boolean;
  /**
   * Aire sobre el primer elemento. Por defecto `spacing.lg`; las pantallas que
   * abren con un encabezado nativo pueden pedir menos sin tocar el resto.
   */
  topPadding?: number;
}) {
  const contentStyle =
    topPadding === undefined ? styles.content : [styles.content, { paddingTop: topPadding }];
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      {scroll ? (
        <ScrollView
          contentContainerStyle={contentStyle}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.content}>{children}</View>
      )}
    </SafeAreaView>
  );
}

/**
 * Pantalla de una pestaña: el `AppHeader` ya consumió el área segura de
 * arriba, así que aquí no se vuelve a aplicar (quedaría una franja vacía) y se
 * deja aire abajo para que el último control no quede pegado a la barra.
 */
export function TabScreen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  return (
    <View style={styles.safe}>
      <StatusBar style="light" />
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.contentTabbed}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.contentTabbed}>{children}</View>
      )}
    </View>
  );
}

export function Card({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={styles.card}>{children}</View>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'success' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  /** Glifo opcional a la izquierda de la etiqueta; la etiqueta manda. */
  icon?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'success' && styles.buttonSuccess,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'danger' && styles.buttonDanger,
        variant === 'ghost' && styles.buttonGhost,
        (disabled || loading) && styles.buttonDisabled,
        pressed && !disabled && !loading && styles.buttonPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' || variant === 'success' ? colors.white : colors.text}
        />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.buttonLabel,
              (variant === 'primary' || variant === 'success' || variant === 'danger') &&
                styles.buttonLabelPrimary,
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  autoCapitalize = 'sentences',
  multiline,
  maxLength,
  onFocus,
  tone = 'default',
  autoComplete,
  textContentType,
  importantForAutofill,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  multiline?: boolean;
  maxLength?: number;
  onFocus?: () => void;
  tone?: 'default' | 'auth';
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
  importantForAutofill?: TextInputProps['importantForAutofill'];
}) {
  // Toggle mostrar/ocultar para campos de contraseña: sin él, un error al
  // escribirla queda invisible.
  const [revealed, setRevealed] = useState(false);
  const isSecret = Boolean(secureTextEntry);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={tone === 'auth' ? colors.authInputPlaceholder : colors.textMuted}
          keyboardType={keyboardType}
          secureTextEntry={isSecret && !revealed}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          maxLength={maxLength}
          onFocus={onFocus}
          autoComplete={autoComplete}
          textContentType={textContentType}
          importantForAutofill={importantForAutofill}
          style={[
            styles.input,
            tone === 'auth' && styles.inputAuth,
            multiline && styles.inputMultiline,
            isSecret && styles.inputSecret,
          ]}
        />
        {isSecret && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setRevealed((current) => !current)}
            style={styles.inputToggle}
          >
            <Text style={styles.inputToggleText}>{revealed ? 'Ocultar' : 'Ver'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}) {
  return (
    <View
      style={[
        styles.badge,
        tone === 'success' && styles.badgeSuccess,
        tone === 'warning' && styles.badgeWarning,
        tone === 'danger' && styles.badgeDanger,
        tone === 'info' && styles.badgeInfo,
      ]}
    >
      <Text
        style={[
          styles.badgeLabel,
          tone === 'success' && styles.badgeLabelSuccess,
          tone === 'warning' && styles.badgeLabelWarning,
          tone === 'danger' && styles.badgeLabelDanger,
          tone === 'info' && styles.badgeLabelInfo,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <Card>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </Card>
  );
}

export function LoadingView({ message = 'Cargando…' }: { message?: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={styles.loadingText}>{message}</Text>
    </View>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export function Divider() {
  return <View style={styles.divider} />;
}

/**
 * A card whose body only mounts while it is open. Two reasons: long lists stop
 * pushing the screen down, and closed sections do not render rows nobody sees.
 * The state is deliberately local, so it resets on every visit.
 */
export function CollapsibleSection({
  title,
  defaultOpen = false,
  badge,
  open: controlledOpen,
  onOpenChange,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  badge?: string;
  /** Cuando se pasa, el estado vive afuera (por ejemplo para abrirlo al fallar una validación). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;

  const toggle = () => {
    const next = !open;
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <View style={[styles.card, open && styles.cardOpen]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={badge ? `${title}, ${badge}` : title}
        onPress={toggle}
        style={({ pressed }) => [styles.sectionHeader, pressed && styles.sectionHeaderPressed]}
      >
        <View style={styles.sectionHeaderText}>
          <Text style={styles.sectionHeaderTitle}>{title}</Text>
          {badge ? <Text style={styles.sectionHeaderBadge}>{badge}</Text> : null}
        </View>
        {/* El glifo solo no se veía: ahora es un botón redondo con borde, del
            tamaño mínimo táctil, que se rellena cuando la sección está abierta. */}
        <View style={[styles.sectionChevronBadge, open && styles.sectionChevronBadgeOpen]}>
          <Text
            style={[styles.sectionChevron, open && styles.sectionChevronOpen]}
            allowFontScaling={false}
          >
            {open ? '\u25BE' : '\u25B8'}
          </Text>
        </View>
      </Pressable>
      {open ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

export const ui = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: typography.title,
    fontWeight: '700',
  },
  heading: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: '700',
  },
  body: {
    color: colors.text,
    fontSize: typography.body,
    lineHeight: 23,
  },
  muted: {
    color: colors.textMuted,
    fontSize: typography.small,
    lineHeight: 21,
  },
  error: {
    color: colors.danger,
    fontSize: typography.small,
    lineHeight: 21,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  link: {
    color: colors.primary,
    fontSize: typography.small,
    fontWeight: '600',
  },
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  contentTabbed: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardPressed: {
    backgroundColor: colors.surfaceElevated,
  },
  /**
   * Sección desplegada: el marco cambia de color y el fondo se tiñe apenas, para
   * que se vea de dónde a dónde llega el bloque que se abrió.
   */
  cardOpen: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(109, 141, 255, 0.08)',
  },
  button: {
    minHeight: layout.primaryAction,
    flexDirection: 'row',
    gap: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
  },
  buttonSecondary: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonSuccess: {
    backgroundColor: colors.success,
  },
  buttonDanger: {
    backgroundColor: colors.danger,
  },
  buttonGhost: {
    backgroundColor: 'transparent',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonLabel: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
  },
  buttonLabelPrimary: {
    color: colors.white,
  },
  field: {
    gap: spacing.xs,
  },
  fieldLabel: {
    color: colors.textMuted,
    fontSize: typography.small,
    fontWeight: '600',
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: typography.body,
    minHeight: layout.primaryAction,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  // Deja aire a la derecha para que el texto no se meta bajo el toggle.
  inputSecret: {
    paddingRight: 72,
  },
  inputToggle: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputToggleText: {
    color: colors.textMuted,
    fontSize: typography.small,
    fontWeight: '700',
  },
  inputAuth: {
    backgroundColor: colors.authInput,
    borderColor: colors.authInputBorder,
    color: colors.authInputText,
  },
  inputMultiline: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    backgroundColor: colors.surfaceElevated,
  },
  badgeSuccess: {
    backgroundColor: 'rgba(57, 194, 127, 0.16)',
  },
  badgeWarning: {
    backgroundColor: 'rgba(242, 184, 75, 0.16)',
  },
  badgeDanger: {
    backgroundColor: 'rgba(242, 109, 109, 0.16)',
  },
  badgeInfo: {
    backgroundColor: 'rgba(109, 141, 255, 0.16)',
  },
  badgeLabel: {
    color: colors.textMuted,
    // Los badges cuentan estado relevante: 12 px era pequeño sobre fondo
    // oscuro; `tiny` sigue libre para texto decorativo.
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  badgeLabelSuccess: {
    color: colors.success,
  },
  badgeLabelWarning: {
    color: colors.warning,
  },
  badgeLabelDanger: {
    color: colors.danger,
  },
  badgeLabelInfo: {
    color: colors.primary,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
  },
  emptyMessage: {
    color: colors.textMuted,
    fontSize: typography.small,
    lineHeight: 22,
  },
  emptyAction: {
    marginTop: spacing.sm,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: typography.small,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    // El encabezado colapsable es un control: tiene que poder tocarse con la
    // misma comodidad que un botón.
    minHeight: layout.touchTarget,
    paddingVertical: spacing.xs,
  },
  sectionHeaderPressed: {
    opacity: 0.7,
  },
  sectionHeaderText: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionHeaderTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
  },
  sectionHeaderBadge: {
    color: colors.textMuted,
    fontSize: typography.tiny,
    fontWeight: '600',
  },
  sectionChevronBadge: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
  },
  sectionChevronBadgeOpen: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  sectionChevron: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '700',
  },
  sectionChevronOpen: {
    color: colors.white,
  },
  sectionBody: {
    gap: spacing.sm,
  },
});
