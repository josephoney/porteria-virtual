import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { Button, ui } from '@/components/ui';
import { LogoutIcon } from '@/components/tab-icons';
import { ZimaLogo } from '@/components/zima-logo';
import { confirmDestructive } from '@/lib/confirm';
import { roleLabel } from '@/lib/format';
import { colors, layout, radius, spacing, typography } from '@/theme';

/**
 * Encabezado único de todas las pestañas.
 *
 * Antes cada pantalla repetía la marca, el nombre, la comunidad y el cierre de
 * sesión al final del scroll. Un solo componente evita que las pestañas se
 * desalineen y deja el cierre de sesión siempre en el mismo lugar.
 *
 * `right` es el hueco reservado para la campana de notificaciones: cuando
 * `add-zima-app-notifications` esté implementado lo llena sin tocar las
 * pantallas. Mientras no exista, no se dibuja una campana que no lleva a nada.
 */
export function AppHeader({ title, right }: { title: string; right?: ReactNode }) {
  const { session, signOut } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  if (!session) return null;

  const { user, activeMembership } = session;
  const context =
    [activeMembership.communityName, activeMembership.unitName].filter(Boolean).join(' · ') ||
    'Sin comunidad asignada';
  const initial = (user.name?.trim() || user.email || '?').slice(0, 1).toUpperCase();
  const version = Constants.expoConfig?.version ?? '—';
  const canEditProfile = activeMembership.role === 'guard';

  const onEditProfile = () => {
    setOpen(false);
    router.push('/guard-profile');
  };

  const onSignOut = () => {
    setOpen(false);
    confirmDestructive({
      title: 'Cerrar sesión',
      message:
        'Vas a salir de la app. Para volver a entrar vas a necesitar tu correo y tu contraseña, y elegir de nuevo la unidad o el rol.',
      confirmLabel: 'Cerrar sesión',
      onConfirm: () => {
        void (async () => {
          await signOut();
          router.replace('/');
        })();
      },
    });
  };

  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.identity}>
        <ZimaLogo height={22} />
        <View style={styles.identityText}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.context} numberOfLines={1}>
            {context}
          </Text>
        </View>
      </View>

      {right}

      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Cuenta de ${user.name || user.email}`}
        accessibilityHint="Abre las opciones de la cuenta"
        style={({ pressed }) => [styles.avatar, pressed && styles.avatarPressed]}
      >
        <Text style={styles.avatarText}>{initial}</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        {/*
         * El fondo NO es un `Pressable` con rol de botón envolviendo la hoja:
         * en web eso produce un `<button>` dentro de otro `<button>` (los
         * botones de la hoja quedan anidados) y el navegador lo rechaza. El
         * gesto de cerrar vive en una capa aparte, hermana de la hoja.
         */}
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityLabel="Cerrar"
            accessibilityRole="button"
          />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.sheetHandle} />
            <Text style={ui.heading} numberOfLines={1}>
              {user.name || 'Tu cuenta'}
            </Text>
            <Text style={ui.muted}>{user.email}</Text>

            <View style={styles.sheetBlock}>
              <Text style={styles.sheetLabel}>Contexto activo</Text>
              <Text style={ui.body}>{roleLabel(activeMembership.role)}</Text>
              <Text style={ui.muted}>{context}</Text>
            </View>

            <Text style={ui.muted}>
              Si necesitas otra unidad o el modo guardia, cierra sesión y vuelve a entrar: la app te
              pedirá el contexto.
            </Text>

            {canEditProfile ? (
              <Button label="Mis datos" variant="secondary" onPress={onEditProfile} />
            ) : null}

            <Button label="Cerrar sesión" variant="danger" onPress={onSignOut} />

            <View style={styles.sheetVersion}>
              <LogoutIcon color={colors.textMuted} size={14} />
              <Text style={styles.version}>Zima QR Access · versión {version}</Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
    minHeight: layout.header,
  },
  identity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: '700',
  },
  context: {
    color: colors.textMuted,
    fontSize: typography.small,
  },
  avatar: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarPressed: {
    opacity: 0.8,
  },
  avatarText: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginBottom: spacing.xs,
  },
  sheetBlock: {
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
  },
  sheetLabel: {
    color: colors.textMuted,
    fontSize: typography.tiny,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sheetVersion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  version: {
    color: colors.textMuted,
    fontSize: typography.tiny,
  },
});
