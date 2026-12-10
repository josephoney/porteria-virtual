import { StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthContext';
import { AppHeader } from '@/components/app-header';
import { DayWeatherCard } from '@/components/day-weather-card';
import { HelpTitle } from '@/components/help-hint';
import { Badge, Button, Card, LoadingView, TabScreen, ui } from '@/components/ui';
import { useClock } from '@/hooks/use-clock';
import { useGuardShift, useShiftElapsed } from '@/hooks/use-guard-shift';
import { useWeather } from '@/hooks/use-weather';
import {
  accessPointTypeLabel,
  directionLabel,
  formatDateTime,
  formatDuration,
  roleLabel,
} from '@/lib/format';
import { colors, spacing } from '@/theme';

/**
 * Inicio del guardia: información, sin acciones.
 *
 * Responde quién sos, en qué comunidad y en qué puerta cumplís el turno, y si
 * el turno está abierto. Iniciar el turno vive en Turno y registrar accesos en
 * Accesos: los botones de antes solo llevaban a otra pestaña a repetir el
 * mismo toque.
 */
export function GuardHomeScreen() {
  const { session } = useAuth();
  const { current, accessPoints, loading, error, reload } = useGuardShift();
  const activeShift = current?.shift ?? null;
  const elapsed = useShiftElapsed(activeShift?.startedAt ?? null);
  const clock = useClock();
  const weather = useWeather();

  if (!session) return null;

  const assignedPointId = session.activeMembership.defaultAccessPointId;
  const assignedPoint = accessPoints.find((point) => point.id === assignedPointId);
  const currentPoint = current?.accessPoint ?? null;
  const firstName = session.user.name?.trim().split(' ')[0] ?? '';

  return (
    <>
      <AppHeader title="Inicio" />
      <TabScreen>
        {loading ? (
          <LoadingView message="Cargando turno…" />
        ) : (
          <>
            <Text style={ui.heading}>¡Bienvenido{firstName ? `, ${firstName}` : ''}!</Text>

            <DayWeatherCard now={clock} weather={weather} />

            {error ? (
              <Card>
                <Text style={ui.error}>{error}</Text>
                <Button label="Reintentar" variant="secondary" onPress={() => void reload()} />
              </Card>
            ) : null}

            {activeShift ? (
              <Card>
                <View style={styles.row}>
                  <HelpTitle
                    title="Turno en curso"
                    help="Registra los accesos en la pestaña Accesos."
                  />
                  {current?.stale ? <Badge label="Turno largo" tone="warning" /> : null}
                </View>
                <Text style={ui.heading}>{currentPoint?.name ?? 'Sin acceso'}</Text>
                <Text style={ui.muted}>
                  Empezó {activeShift.startedAt ? formatDateTime(activeShift.startedAt) : '—'}
                </Text>
                {/* La duración se actualiza cada segundo, no solo al recargar. */}
                <Text style={styles.elapsed}>{formatDuration(elapsed)}</Text>
              </Card>
            ) : (
              <Card>
                <Text style={ui.sectionTitle}>Sin turno abierto</Text>
                <Text style={ui.muted}>
                  Inicia el turno en la pestaña Turno para registrar accesos en tu puerta.
                </Text>
              </Card>
            )}

            <Card>
              <Text style={styles.label}>Comunidad</Text>
              <Text style={ui.title}>
                {session.activeMembership.communityName ?? 'Sin comunidad asignada'}
              </Text>

              <Text style={styles.label}>Puerta asignada</Text>
              <Text style={ui.body}>
                {assignedPoint ? assignedPoint.name : 'Sin puerta disponible'}
              </Text>
              <Text style={ui.muted}>
                {assignedPoint
                  ? `${accessPointTypeLabel(assignedPoint.type)} · ${directionLabel(
                      assignedPoint.direction,
                    )}`
                  : assignedPointId
                    ? 'La puerta asignada ya no está activa: elige otra en Turno.'
                    : 'El administrador todavía no te asignó una puerta.'}
              </Text>

              <Text style={ui.muted}>Rol: {roleLabel(session.activeMembership.role)}</Text>
            </Card>
          </>
        )}
      </TabScreen>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  elapsed: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
  },
});
