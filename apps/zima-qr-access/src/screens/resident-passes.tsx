import { passStateBadge, passStatusTone, type PassStatus } from '@porteria/shared';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PassWithPath } from '@/api/passes';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader } from '@/components/app-header';
import { Badge, Button, Card, EmptyState, LoadingView, TabScreen, ui } from '@/components/ui';
import { useFocusReload } from '@/hooks/use-focus-reload';
import { errorMessage } from '@/lib/errors';
import { formatDate, presenceLabel, statusLabel } from '@/lib/format';
import { colors, layout, radius, spacing } from '@/theme';

type Filter = 'all' | PassStatus;

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'active', label: 'Activos' },
  { value: 'all', label: 'Todos' },
  { value: 'used', label: 'Usados' },
  { value: 'revoked', label: 'Revocados' },
  { value: 'expired', label: 'Expirados' },
];

/**
 * Accesos del residente: sus pases, con el filtro de activos primero.
 *
 * Es la pestaña de trabajo, no la portada: aquí sí se crea, se filtra y se
 * entra al detalle de cada pase.
 */
export function ResidentPassesScreen() {
  const { request } = useAuth();
  const router = useRouter();
  const [passes, setPasses] = useState<PassWithPath[]>([]);
  // Abre en "Activos": es lo que el residente viene a ver el 90 % de las veces.
  const [filter, setFilter] = useState<Filter>('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = filter === 'all' ? '' : `?status=${encodeURIComponent(filter)}`;
      const rows = await request<PassWithPath[]>(`/api/passes${query}`);
      setPasses(rows);
      setError(null);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [request, filter]);

  useFocusReload(load);

  return (
    <>
      <AppHeader title="Accesos" />
      <TabScreen>
        <Button label="Crear pase" onPress={() => router.push('/create')} />

        <View style={styles.filters} accessibilityRole="tablist">
          {FILTERS.map((option) => {
            const selected = filter === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setFilter(option.value)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={`Filtrar ${option.label}`}
                style={({ pressed }) => [
                  styles.chip,
                  selected && styles.chipSelected,
                  pressed && styles.chipPressed,
                ]}
              >
                <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {loading ? <LoadingView message="Cargando pases…" /> : null}
        {error ? <Text style={ui.error}>{error}</Text> : null}

        {!loading && passes.length === 0 ? (
          filter === 'active' ? (
            <EmptyState
              title="Sin pases activos"
              message="Crea un pase para que tu visita pueda entrar mostrando un QR dinámico."
              action={
                <Button
                  label="Crear mi primer pase"
                  variant="secondary"
                  onPress={() => router.push('/create')}
                />
              }
            />
          ) : (
            <EmptyState
              title="Nada en este filtro"
              message="No hay pases con ese estado. Prueba con Activos o con Todos."
              action={
                <Button label="Ver activos" variant="secondary" onPress={() => setFilter('active')} />
              }
            />
          )
        ) : null}

        {!loading
          ? passes.map((pass) => {
              const state = passStateBadge(pass);
              return (
                <Card key={pass.id} onPress={() => router.push(`/pass/${pass.id}`)}>
                  <View style={styles.row}>
                    <Text style={[ui.sectionTitle, styles.grow]}>
                      {pass.visitorFirstName} {pass.visitorLastName}
                    </Text>
                    <View style={styles.badges}>
                      <Badge label={statusLabel(pass.status)} tone={passStatusTone(pass.status)} />
                      {state ? <Badge label={state.label} tone={state.tone} /> : null}
                    </View>
                  </View>
                  <Text style={ui.muted}>{pass.locationPath}</Text>
                  <Text style={ui.muted}>
                    {formatDate(pass.validFrom)} · {presenceLabel(pass.presenceState)}
                  </Text>
                  {pass.vehiclePlate ? (
                    <Text style={ui.muted}>Vehículo {pass.vehiclePlate}</Text>
                  ) : null}
                </Card>
              );
            })
          : null}

        <Button label="Actualizar" variant="ghost" onPress={() => void load()} />
      </TabScreen>
    </>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: layout.touchTarget,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(109, 141, 255, 0.16)',
  },
  chipPressed: {
    opacity: 0.85,
  },
  chipLabel: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
  chipLabelSelected: {
    color: colors.primary,
  },
  badges: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  grow: {
    flex: 1,
  },
});
