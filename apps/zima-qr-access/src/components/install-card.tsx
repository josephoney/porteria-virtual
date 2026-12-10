import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { useInstallPrompt } from '@/lib/install';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * Invitación a instalar la PWA. Solo aparece en el navegador: en nativo la app
 * ya está instalada. Sin `beforeinstallprompt` (iOS, o un navegador que no
 * ofrece el diálogo) cambia el botón por la instrucción manual del sistema.
 */
export function InstallCard() {
  const { visible, canPrompt, platform, promptInstall, dismiss } = useInstallPrompt();

  if (!visible) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Instala la app</Text>
      <Text style={styles.body}>
        {canPrompt
          ? 'Queda con su ícono en la pantalla de inicio y abre a pantalla completa.'
          : platform === 'ios'
            ? 'Toca Compartir y elige «Añadir a pantalla de inicio».'
            : 'En el menú del navegador elige «Instalar aplicación».'}
      </Text>
      <View style={styles.actions}>
        {/* Secundaria: en el login la acción principal sigue siendo Ingresar. */}
        {canPrompt ? (
          <Button label="Instalar" variant="secondary" onPress={() => void promptInstall()} />
        ) : null}
        <Button label="Ahora no" variant="ghost" onPress={dismiss} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    // El borde tintado lo separa de las tarjetas de contenido sin gritar.
    borderColor: 'rgba(109, 141, 255, 0.45)',
    backgroundColor: colors.surface,
  },
  title: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
  },
  body: {
    color: colors.textMuted,
    fontSize: typography.small,
    lineHeight: 21,
  },
  actions: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
