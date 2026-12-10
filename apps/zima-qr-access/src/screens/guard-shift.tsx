import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { changeAccessPoint, endShift, startShift } from '@/api/shifts';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader } from '@/components/app-header';
import { HelpTitle } from '@/components/help-hint';
import { Badge, Button, Card, EmptyState, LoadingView, TabScreen, ui } from '@/components/ui';
import { useGuardShift, useShiftElapsed } from '@/hooks/use-guard-shift';
import { confirmDestructive } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { formatDateTime, formatDuration } from '@/lib/format';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Turno del guardia: iniciarlo, cambiarlo, cerrarlo y ver el historial.
 *
 * Es la pantalla del turno y nada más: iniciar, cambiar de acceso y cerrar.
 * Escanear vive en Accesos y el resumen en Inicio, así que acá no se repiten.
 */
export function GuardShiftScreen() {
  const { session, request } = useAuth();
  const { current, accessPoints, history, loading, error, reload, setCurrent } = useGuardShift();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [mode, setMode] = useState<'idle' | 'change'>('idle');
  const [pickedAccessPointId, setPickedAccessPointId] = useState<string | null>(null);

  const activeShift = current?.shift ?? null;
  const elapsed = useShiftElapsed(activeShift?.startedAt ?? null);

  if (!session) return null;

  const communityId = session.activeMembership.communityId;
  const currentAccessPoint = current?.accessPoint ?? null;
  const defaultAccessPoint = accessPoints.find(
    (point) => point.id === session.activeMembership.defaultAccessPointId,
  );
  // El acceso asignado va preseleccionado, pero solo mientras siga existiendo.
  const selectedAccessPointId =
    pickedAccessPointId && accessPoints.some((point) => point.id === pickedAccessPointId)
      ? pickedAccessPointId
      : (defaultAccessPoint?.id ?? accessPoints[0]?.id ?? null);
  const selectedAccessPoint =
    accessPoints.find((point) => point.id === selectedAccessPointId) ?? null;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await reload({ silent: true });
    } catch (failure) {
      setActionError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  const onStart = () => {
    if (!selectedAccessPointId) return;
    void run(async () => {
      const next = await startShift(request, { accessPointId: selectedAccessPointId });
      setCurrent(next);
      setMode('idle');
    });
  };

  const onChange = (accessPointId: string) => {
    if (!activeShift) return;
    void run(async () => {
      const next = await changeAccessPoint(request, activeShift.id, { accessPointId });
      setCurrent(next);
      setMode('idle');
    });
  };

  const onEnd = () => {
    if (!activeShift) return;
    confirmDestructive({
      title: 'Cerrar turno',
      message:
        'Los accesos registrados quedan en la bitácora. Para volver a registrar accesos tendrás que iniciar un turno nuevo.',
      confirmLabel: 'Cerrar turno',
      onConfirm: () =>
        void run(async () => {
          const next = await endShift(request, activeShift.id);
          setCurrent(next);
          setMode('idle');
        }),
    });
  };

  return (
    <>
      <AppHeader title="Turno" />
      <TabScreen>
        {loading ? (
          <LoadingView message="Cargando turno…" />
        ) : (
          <>
            {error ? (
              <Card>
                <Text style={ui.error}>{error}</Text>
                <Button label="Reintentar" variant="secondary" onPress={() => void reload()} />
              </Card>
            ) : null}
            {actionError ? <Text style={ui.error}>{actionError}</Text> : null}

            {!activeShift ? (
              <Card>
                <HelpTitle
                  title="Iniciar turno"
                  help="Elige el punto de acceso donde vas a cubrir el turno."
                />
                {!communityId ? (
                  <Text style={ui.error}>Tu usuario no tiene una comunidad asignada.</Text>
                ) : null}
                {accessPoints.length === 0 ? (
                  <EmptyState
                    title="Sin accesos activos"
                    message="El administrador todavía no configuró porterías para esta comunidad."
                  />
                ) : (
                  <>
                    {accessPoints.map((point) => {
                      const selected = point.id === selectedAccessPointId;
                      return (
                        <Pressable
                          key={point.id}
                          accessibilityRole="radio"
                          accessibilityState={{ selected }}
                          accessibilityLabel={point.name}
                          onPress={() => setPickedAccessPointId(point.id)}
                          style={({ pressed }) => [
                            styles.accessOption,
                            selected && styles.accessOptionSelected,
                            pressed && styles.accessOptionPressed,
                          ]}
                        >
                          <View style={styles.optionRow}>
                            <View style={[styles.radio, selected && styles.radioSelected]}>
                              {selected ? <View style={styles.radioDot} /> : null}
                            </View>
                            <Text style={styles.optionName}>{point.name}</Text>
                            {point.id === session.activeMembership.defaultAccessPointId ? (
                              <Badge label="Asignado" tone="info" />
                            ) : null}
                          </View>
                          <Text style={ui.muted}>
                            {point.type} · {point.direction}
                          </Text>
                        </Pressable>
                      );
                    })}
                    <Button
                      label={
                        selectedAccessPoint
                          ? `Iniciar turno en ${selectedAccessPoint.name}`
                          : 'Iniciar turno'
                      }
                      variant="success"
                      onPress={onStart}
                      loading={busy}
                      disabled={busy || !selectedAccessPointId}
                    />
                  </>
                )}
              </Card>
            ) : (
              <Card>
                <View style={styles.optionRow}>
                  <Text style={ui.sectionTitle}>Turno en curso</Text>
                  {current?.stale ? <Badge label="Turno largo" tone="warning" /> : null}
                </View>
                <Text style={ui.heading}>{currentAccessPoint?.name ?? 'Sin acceso'}</Text>
                <Text style={ui.muted}>
                  Inicio: {activeShift.startedAt ? formatDateTime(activeShift.startedAt) : '—'}
                </Text>
                <Text style={ui.muted}>Duración: {formatDuration(elapsed)}</Text>
                <Button
                  label={mode === 'change' ? 'No cambiar de acceso' : 'Cambiar de acceso'}
                  variant="secondary"
                  onPress={() => setMode(mode === 'change' ? 'idle' : 'change')}
                  disabled={busy}
                />
                <Button label="Cerrar turno" variant="danger" onPress={onEnd} disabled={busy} />
              </Card>
            )}

            {mode === 'change' && activeShift ? (
              <Card>
                <Text style={ui.sectionTitle}>Cambiar de acceso</Text>
                {accessPoints
                  .filter((point) => point.id !== currentAccessPoint?.id)
                  .map((point) => (
                    <Card key={point.id} onPress={() => onChange(point.id)}>
                      <Text style={ui.body}>{point.name}</Text>
                      <Text style={ui.muted}>
                        {point.type} · {point.direction}
                      </Text>
                    </Card>
                  ))}
                <Button label="Cancelar" variant="ghost" onPress={() => setMode('idle')} />
              </Card>
            ) : null}

            <Text style={styles.sectionTitle}>Historial de turnos</Text>
            {history.length === 0 ? (
              <EmptyState
                title="Sin turnos registrados"
                message="Cuando cierres tu primer turno va a aparecer aquí con su duración."
              />
            ) : (
              history.map((item) => (
                <View key={item.id} style={styles.historyRow}>
                  <View style={styles.optionRow}>
                    <Text style={styles.historyPoint}>{item.accessPointName ?? 'Sin acceso'}</Text>
                    <Badge
                      label={item.status === 'open' ? 'Abierto' : 'Cerrado'}
                      tone={item.status === 'open' ? 'success' : 'neutral'}
                    />
                  </View>
                  <Text style={ui.muted}>
                    {formatDateTime(item.startedAt)} · {formatDuration(item.durationSeconds)}
                  </Text>
                </View>
              ))
            )}
          </>
        )}
      </TabScreen>
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  accessOption: {
    gap: spacing.xs,
    minHeight: layout.touchTarget,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    padding: spacing.md,
  },
  accessOptionSelected: {
    borderColor: colors.primary,
  },
  accessOptionPressed: {
    opacity: 0.85,
  },
  optionName: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  historyRow: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  historyPoint: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
});
