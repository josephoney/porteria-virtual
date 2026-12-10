import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthContext';
import { homeForRole } from '@/auth/roles';
import { Button, Field, LoadingView, Screen, ui } from '@/components/ui';
import { AuthBackground } from '@/components/auth-background';
import { InstallCard } from '@/components/install-card';
import { ZimaLogo } from '@/components/zima-logo';
import { errorMessage } from '@/lib/errors';
import { useVisualViewportHeight } from '@/lib/use-visual-viewport';
import { colors, radius, spacing, typography } from '@/theme';

export default function LoginScreen() {
  const { session, pendingSelection, loading, signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Alto visible real: con el teclado abierto en el teléfono es menor que la
  // ventana, y sin esto el campo de la contraseña queda debajo del teclado.
  const viewportHeight = useVisualViewportHeight();

  if (loading) {
    return <LoadingView message="Restaurando sesión…" />;
  }
  if (session) {
    return <Redirect href={homeForRole(session.activeMembership.role)} />;
  }
  if (pendingSelection) {
    return <Redirect href="/context" />;
  }

  const onSubmit = async () => {
    if (!email.trim() || !password) {
      setError('Completa email y contraseña.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const result = await signIn(email, password);
      if (result.kind === 'selection') {
        router.replace('/context');
        return;
      }
      router.replace(homeForRole(result.session.activeMembership.role));
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scroll={false}>
      <AuthBackground />

      <KeyboardAvoidingView
        // `maxHeight` y no `height`: el contenedor padre es flex y `flex: 1` (que
        // en CSS equivale a `flex-basis: 0%`) ignora un alto explícito. El tope
        // sí manda, así que el formulario se encoge al espacio visible.
        style={[styles.keyboard, viewportHeight ? { maxHeight: viewportHeight } : null]}
        // En web el alto ya viene del viewport visible; `height` ahí no aplica.
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'web' ? undefined : 'height'}
      >
        {/*
          El formulario scrollea y se adapta al teclado: cuando el gestor de
          contraseñas completa la cuenta, el botón de Ingresar sigue a la vista
          en vez de quedar debajo. `keyboardShouldPersistTaps` deja que el primer
          toque actúe aunque el teclado esté abierto.
        */}
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.hero, styles.centerStart]}>
            <ZimaLogo />
            <Text style={ui.title}>QR Access</Text>
            <Text style={styles.subtitle}>Acceso a tu comunidad.</Text>
          </View>

          <View style={[styles.stack, styles.centerEnd]}>
            <View style={styles.formCard}>
              <Text style={styles.kicker}>ACCESO SEGURO</Text>
              <Field
                label="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                importantForAutofill="yes"
                tone="auth"
              />
              <Field
                label="Contraseña"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                importantForAutofill="yes"
                tone="auth"
              />
              {error ? <Text style={ui.error}>{error}</Text> : null}
              <Button label="Ingresar" onPress={onSubmit} loading={submitting} />
            </View>
            <InstallCard />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  keyboard: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    gap: spacing.xxl,
    padding: spacing.lg,
  },
  /*
   * Centrado sin `justifyContent: 'center'`: con el teclado abierto el
   * contenido es más alto que la pantalla y el centrado recorta lo de arriba,
   * que después no se puede recuperar scrolleando. Los márgenes automáticos
   * centran cuando sobra lugar y se vuelven 0 cuando falta.
   */
  centerStart: {
    marginTop: 'auto',
  },
  centerEnd: {
    marginBottom: 'auto',
  },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.body,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 22,
  },
  stack: {
    gap: spacing.md,
  },
  formCard: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.authCard,
  },
  kicker: {
    color: colors.textMuted,
    fontSize: typography.tiny,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
});
