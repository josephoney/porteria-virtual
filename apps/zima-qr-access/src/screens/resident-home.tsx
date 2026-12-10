import { isPermanentPass, passStateBadge, passStatusTone } from '@porteria/shared';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PassWithPath } from '@/api/passes';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader } from '@/components/app-header';
import { DayWeatherCard } from '@/components/day-weather-card';
import { InstallCard } from '@/components/install-card';
import { Badge, Button, Card, EmptyState, LoadingView, TabScreen, ui } from '@/components/ui';
import { useClock } from '@/hooks/use-clock';
import { useFocusReload } from '@/hooks/use-focus-reload';
import { useWeather } from '@/hooks/use-weather';
import { errorMessage } from '@/lib/errors';
import { formatDate, presenceLabel, statusLabel } from '@/lib/format';
import { spacing } from '@/theme';

/** Cuántos pases se listan en la portada antes de mandar a la pestaña Accesos. */
const HOME_PASS_LIMIT = 3;

/**
 * Inicio del residente: estado, no formularios.
 *
 * La portada responde tres preguntas —quién soy, en qué unidad estoy y qué
 * pases tengo activos— y deja una sola acción principal. El formulario de pase
 * y el historial viven en sus propias pantallas.
 */
export function ResidentHomeScreen() {
  const { session, request } = useAuth();
  const router = useRouter();
  const [passes, setPasses] = useState<PassWithPath[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const rows = await request<PassWithPath[]>('/api/passes?status=active');
      setPasses(rows);
      setError(null);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [request]);

  useFocusReload(load);
  const clock = useClock();
  const weather = useWeather();

  if (!session) return null;

  const unitAssigned = Boolean(session.activeMembership.locationUnitId);
  const firstName = session.user.name?.split(' ')[0] ?? '';
  const visible = passes.slice(0, HOME_PASS_LIMIT);

  return (
    <>
      <AppHeader title={`Hola${firstName ? `, ${firstName}` : ''}`} />
      <TabScreen>
        {/* Día, hora y clima: el primer dato del cuerpo, también mientras
            cargan los pases. */}
        <DayWeatherCard now={clock} weather={weather} />

        {loading ? (
          <LoadingView message="Cargando tus pases…" />
        ) : (
          <>
            {!unitAssigned ? (
              <Card>
                <Text style={ui.sectionTitle}>Falta asignar tu unidad</Text>
                <Text style={ui.muted}>
                  Tu membresía no tiene una unidad asociada. Pídele al administrador que la asigne
                  para poder crear pases.
                </Text>
              </Card>
            ) : null}

            {/* Una sola acción principal: crear un pase. Sin pases, esa acción vive
                dentro del estado vacío y no se repite acá arriba. */}
            {passes.length > 0 ? (
              <Button
                label="Crear pase"
                onPress={() => router.push('/create')}
                disabled={!unitAssigned}
              />
            ) : null}

            <View style={styles.summary}>
              <Text style={ui.sectionTitle}>Pases activos</Text>
              <Badge label={String(passes.length)} tone={passes.length > 0 ? 'info' : 'neutral'} />
            </View>

            {error ? <Text style={ui.error}>{error}</Text> : null}

            {passes.length === 0 ? (
              <EmptyState
                title="No tienes pases activos"
                message="Un pase es una autorización para que tu visita entre mostrando un QR. Puedes crearlo ahora y compartirlo."
                action={
                  <Button
                    label="Crear pase"
                    onPress={() => router.push('/create')}
                    disabled={!unitAssigned}
                  />
                }
              />
            ) : (
              visible.map((pass) => {
                const state = passStateBadge(pass);
                return (
                  <Card key={pass.id} onPress={() => router.push(`/pass/${pass.id}`)}>
                    <View style={styles.passHeader}>
                      <Text style={ui.sectionTitle}>
                        {pass.visitorFirstName} {pass.visitorLastName}
                      </Text>
                      <View style={styles.badges}>
                        <Badge
                          label={statusLabel(pass.status)}
                          tone={passStatusTone(pass.status)}
                        />
                        {state ? <Badge label={state.label} tone={state.tone} /> : null}
                      </View>
                    </View>
                    <Text style={ui.muted}>{pass.locationPath}</Text>
                    <Text style={ui.muted}>
                      {isPermanentPass(pass.validUntil)
                        ? 'Sin vencimiento'
                        : `Vence ${formatDate(pass.validUntil)}`}{' '}
                      · {presenceLabel(pass.presenceState)}
                    </Text>
                    {pass.vehiclePlate ? (
                      <Text style={ui.muted}>Vehículo {pass.vehiclePlate}</Text>
                    ) : null}
                  </Card>
                );
              })
            )}

            <InstallCard />

            {passes.length > HOME_PASS_LIMIT ? (
              <Button
                label={`Ver los ${passes.length} pases`}
                variant="secondary"
                onPress={() => router.push('/accesos')}
              />
            ) : null}

            <Button label="Actualizar" variant="ghost" onPress={() => void load()} />
          </>
        )}
      </TabScreen>
    </>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  passHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
