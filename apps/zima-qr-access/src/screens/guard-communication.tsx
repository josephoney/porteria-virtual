import { StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button, Card, TabScreen, ui } from '@/components/ui';
import { PanicIcon } from '@/components/tab-icons';
import { colors, spacing, typography } from '@/theme';

/**
 * Comunicación con la central y botón de pánico.
 *
 * Ninguna de las dos cosas está implementada: no hay llamadas ni alertas en el
 * backend. La pestaña existe porque es el lugar estable donde van a vivir, y
 * declara el estado en vez de ofrecer un botón que no hace nada. Un botón de
 * pánico que no avisa a nadie es peor que no tener botón.
 */
export function GuardCommunicationScreen() {
  return (
    <>
      <AppHeader title="Comunicación" />
      <TabScreen>
        <Card>
          <Text style={styles.label}>Central de monitoreo</Text>
          <Text style={ui.heading}>Todavía no disponible</Text>
          <Text style={ui.muted}>
            Aquí vas a poder llamar a la central y recibir sus comunicados. Mientras no esté
            habilitado, usa el teléfono o la radio de la portería.
          </Text>
        </Card>

        <Card>
          <View style={styles.panicHeader}>
            <View style={styles.panicIcon}>
              <PanicIcon color={colors.danger} size={26} />
            </View>
            <View style={styles.panicText}>
              <Text style={styles.panicTitle}>Botón de pánico</Text>
              <Text style={ui.muted}>Avisará a la central con tu ubicación y tu turno.</Text>
            </View>
          </View>
          {/* Deshabilitado a propósito: sin backend no hay a quién avisar. */}
          <Button label="Pedir ayuda (no disponible)" variant="danger" onPress={() => undefined} disabled />
          <Text style={ui.muted}>
            Se habilita cuando la central pueda recibir la alerta. Si necesitas ayuda ahora, llama
            por teléfono.
          </Text>
        </Card>

        <Card>
          <Text style={styles.label}>Comunicados</Text>
          <Text style={ui.muted}>
            Los avisos de la administración y de la central van a aparecer en esta pestaña, con la
            fecha y el turno en que se recibieron.
          </Text>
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
  panicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  panicIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(242, 109, 109, 0.14)',
  },
  panicText: {
    flex: 1,
    gap: 2,
  },
  panicTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
  },
});
