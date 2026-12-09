import { StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthContext';
import { AppHeader } from '@/components/app-header';
import { Badge, Card, TabScreen, ui } from '@/components/ui';
import { roleLabel } from '@/lib/format';
import { colors, spacing, typography } from '@/theme';

/**
 * Mientras `add-delegated-subusers` no esté implementado no existe el endpoint
 * de integrantes ni el de invitaciones. Cuando llegue, esta constante se apaga
 * y la pestaña pide la lista; hasta entonces la pantalla explica el estado en
 * vez de fallar o de mostrar una acción que no hace nada.
 */
const UNIT_MEMBERS_API_AVAILABLE = false;

/**
 * Mi unidad: dónde vive el residente y quién más comparte esa unidad.
 *
 * Es una pantalla de consulta. Lo único que se puede hacer aquí es invitar a
 * alguien, y eso solo lo ve el responsable de la unidad.
 */
export function ResidentUnitScreen() {
  const { session } = useAuth();

  if (!session) return null;

  const { activeMembership } = session;
  const unitName = activeMembership.unitName ?? null;
  const communityName = activeMembership.communityName ?? null;
  const responsible = activeMembership.role === 'owner' || activeMembership.role === 'tenant';

  return (
    <>
      <AppHeader title="Mi unidad" />
      <TabScreen>
        <Card>
          <Text style={styles.label}>Unidad</Text>
          <Text style={ui.title}>{unitName ?? 'Sin unidad asignada'}</Text>
          <Text style={ui.muted}>{communityName ?? 'Sin comunidad asignada'}</Text>
          {!unitName ? (
            <Text style={ui.muted}>
              Pídele al administrador que asocie tu membresía a una unidad. Sin unidad no se pueden
              crear pases.
            </Text>
          ) : null}
        </Card>

        <Card>
          <Text style={styles.label}>Tu vínculo</Text>
          <View style={styles.badgeRow}>
            <Badge label={roleLabel(activeMembership.role)} tone="info" />
            {responsible ? <Badge label="Responsable" tone="success" /> : null}
          </View>
          <Text style={ui.muted}>
            {responsible
              ? 'Como responsable de la unidad puedes invitar a las personas que viven contigo.'
              : 'Solo el responsable de la unidad puede invitar o retirar integrantes.'}
          </Text>
        </Card>

        <Card>
          <Text style={styles.label}>Personas en la unidad</Text>
          {UNIT_MEMBERS_API_AVAILABLE ? null : (
            <>
              <Text style={ui.body}>Todavía no disponible en la app</Text>
              <Text style={ui.muted}>
                Estamos preparando la invitación por correo: el responsable escribe el correo de la
                persona, esa persona entra con un enlace y desde ese momento ve la misma unidad, sin
                crear una cuenta nueva. Mientras tanto, pídele al administrador que agregue a las
                personas de tu unidad.
              </Text>
            </>
          )}
        </Card>
      </TabScreen>
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    color: colors.textMuted,
    fontSize: typography.tiny,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginVertical: spacing.xs,
  },
});
