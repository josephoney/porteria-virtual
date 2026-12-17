import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ElementRef } from 'react';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  type BitacoraEntryDto,
  type ScanDecisionResponse,
  type ScanPassResponse,
} from '@porteria/shared';

import { confirmScan, rejectScan, scanPass } from '@/api/access';
import { listBitacora } from '@/api/bitacora';
import { useAuth } from '@/auth/AuthContext';
import { AppHeader } from '@/components/app-header';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  LoadingView,
  TabScreen,
  ui,
} from '@/components/ui';
import { DetailRow, DetailTable } from '@/components/detail-table';
import { EvidenceCapture } from '@/components/evidence-capture';
import { HelpHint } from '@/components/help-hint';
import { IdentityCheck } from '@/components/identity-check';
import { ScanIcon } from '@/components/tab-icons';
import { useBitacoraStream } from '@/hooks/use-bitacora-stream';
import { useFocusReload } from '@/hooks/use-focus-reload';
import { useGuardShift } from '@/hooks/use-guard-shift';
import { reasonText, toActivityItem } from '@/lib/bitacora';
import { errorMessage } from '@/lib/errors';
import { formatTime, formatValidityLines } from '@/lib/format';
import { colors, radius, spacing, typography } from '@/theme';

// La previsualización describe lo que el pase hará ahora, así que va en
// presente. El pasado queda para la bitácora y el historial.
function actionLabel(action: string | null): string {
  if (action === 'entry') return 'Ingreso';
  if (action === 'exit') return 'Salida';
  return 'Acción';
}

/** Acceso se lee como comunidad + puerta; si falta una, queda la otra. */
function accessLabel(communityName: string, accessPointName: string): string {
  return [communityName, accessPointName]
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(' · ');
}

/**
 * Accesos del guardia: escanear el QR, verificar la cédula y ver la actividad
 * del turno en curso.
 *
 * La cámara no se monta al abrir la pestaña; solo cuando el guardia toca
 * "Escanear QR", para que el dispositivo no la retenga mientras atiende en la
 * puerta sin escanear.
 */
export function GuardScanScreen() {
  const { session, request, refreshSession } = useAuth();
  const router = useRouter();
  const { current, loading, error, reload } = useGuardShift();
  const [permission, requestPermission] = useCameraPermissions();

  const [activity, setActivity] = useState<BitacoraEntryDto[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [popup, setPopup] = useState('');
  const [scanResult, setScanResult] = useState<ScanPassResponse | null>(null);
  const [decision, setDecision] = useState<ScanDecisionResponse | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanned, setScanned] = useState(false);
  const [note, setNote] = useState('');
  const modalScrollRef = useRef<ElementRef<typeof ScrollView>>(null);

  const activeShift = current?.shift ?? null;
  const shiftId = activeShift?.id ?? null;

  /**
   * La actividad es la bitácora filtrada por turno: existe mientras el turno
   * está abierto. Cerrar el turno vacía la lista, nunca los registros.
   */
  const loadActivity = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!shiftId) {
        setActivity([]);
        setActivityError(null);
        setActivityLoading(false);
        return;
      }
      if (!silent) setActivityLoading(true);
      try {
        const result = await listBitacora(request, { shiftId });
        setActivity(result.items);
        setActivityError(null);
      } catch (activityFailure) {
        // Un refresco de fondo que falla no reemplaza la lista que el guardia
        // ya está leyendo: el próximo intervalo lo vuelve a intentar.
        if (!silent) setActivityError(errorMessage(activityFailure));
      } finally {
        if (!silent) setActivityLoading(false);
      }
    },
    [request, shiftId],
  );

  const refreshActivity = useCallback(() => loadActivity({ silent: true }), [loadActivity]);

  /**
   * Una sola recarga por ráfaga: si entran diez movimientos seguidos, la lista
   * se pide una vez y no diez.
   */
  const pendingRefresh = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleRefresh = useCallback(() => {
    if (pendingRefresh.current) return;
    pendingRefresh.current = setTimeout(() => {
      pendingRefresh.current = null;
      void refreshActivity();
    }, 400);
  }, [refreshActivity]);

  useEffect(
    () => () => {
      if (pendingRefresh.current) clearTimeout(pendingRefresh.current);
    },
    [],
  );

  // La bitácora se empuja desde el servidor, igual que en el panel del admin:
  // un movimiento registrado en otra puerta aparece sin tocar nada.
  useBitacoraStream({
    enabled: Boolean(shiftId),
    token: session?.accessToken ?? null,
    communityId: session?.activeMembership.communityId ?? null,
    onEntry: scheduleRefresh,
    onUnauthorized: () => void refreshSession(),
  });

  // El sondeo de 30 s queda como respaldo para cuando el stream no puede
  // mantenerse abierto; con la conexión viva el refresco llega al instante.
  useFocusReload(loadActivity, { everyMs: 30_000, silentRun: refreshActivity });

  const resetScan = () => {
    setScanResult(null);
    setDecision(null);
    setScanError(null);
    setScanned(false);
    setCameraOpen(false);
    setNote('');
  };

  const closePopup = () => {
    setPopup('');
    resetScan();
  };

  // Aviso de registro: se cierra solo y deja el escáner listo para el siguiente.
  useEffect(() => {
    if (!popup) return;
    const timer = setTimeout(() => {
      setPopup('');
      resetScan();
    }, 4000);
    return () => clearTimeout(timer);
    // `resetScan` solo toca setters, así que el único disparador real es el aviso.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popup]);

  const announce = (message: string) => {
    // El guardia decide sin mirar el teléfono: el resultado se anuncia también
    // por el lector de pantalla.
    AccessibilityInfo.announceForAccessibility(message);
  };

  /**
   * El permiso se pide al escanear, no al entrar al turno: un guardia que no
   * está escaneando no debe tener la cámara corriendo.
   */
  const openCamera = async () => {
    setScanned(false);
    setScanError(null);
    if (!permission?.granted) {
      const next = await requestPermission();
      if (!next.granted) {
        setScanError(
          'Necesitamos permiso de cámara para escanear el QR. Puedes verificar la identidad con la cédula.',
        );
        return;
      }
    }
    setCameraOpen(true);
  };

  const runScan = async (qrToken: string) => {
    const value = qrToken.trim();
    if (!value) return;
    setBusy(true);
    setScanError(null);
    setDecision(null);
    setScanResult(null);
    setNote('');
    setScanned(true);
    try {
      const result = await scanPass(request, value);
      setScanResult(result);
      announce(
        result.authorized
          ? `Autorizado. ${result.visitor.firstName} ${result.visitor.lastName}`
          : `Denegado. ${result.visitor.firstName} ${result.visitor.lastName}`,
      );
    } catch (scanFailure) {
      setScanError(null);
      setPopup(errorMessage(scanFailure));
      announce('Sin registro para este código.');
    } finally {
      setBusy(false);
      setCameraOpen(false);
    }
  };

  const finishDecision = async (message: string) => {
    setFlash(message);
    announce(message);
    await loadActivity();
    await reload({ silent: true });
    setTimeout(() => {
      setFlash(null);
      resetScan();
    }, 2500);
  };

  const onConfirm = async () => {
    if (!scanResult?.scanId) return;
    setBusy(true);
    setScanError(null);
    try {
      // El campo siempre está visible: lo que el guardia escriba viaja con la
      // confirmación, y una nota vacía simplemente se omite.
      const result = await confirmScan(request, scanResult.scanId, note.trim() || undefined);
      setDecision(result);
      await finishDecision('Ingreso registrado. Listo para el siguiente.');
    } catch (confirmError) {
      setScanError(errorMessage(confirmError));
    } finally {
      setBusy(false);
    }
  };

  const onReject = async () => {
    if (!scanResult?.scanId) return;
    setBusy(true);
    setScanError(null);
    try {
      const result = await rejectScan(request, scanResult.scanId, note.trim() || undefined);
      setDecision(result);
      await finishDecision('Ingreso rechazado. Listo para el siguiente.');
    } catch (rejectError) {
      setScanError(errorMessage(rejectError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AppHeader title="Accesos" />
      <TabScreen>
        {loading ? (
          <LoadingView message="Cargando turno…" />
        ) : !activeShift ? (
          // Sin turno no hay dónde registrar: se explica y se lleva a Turno en
          // vez de mostrar un escáner que va a fallar.
          <Card>
            <Text style={ui.sectionTitle}>Primero inicia el turno</Text>
            <Text style={ui.muted}>
              Los accesos se registran dentro de un turno. Inícialo en Turno y vuelve a esta
              pantalla para escanear.
            </Text>
            <Button label="Ir a Turno" onPress={() => router.push('/turno')} />
          </Card>
        ) : (
          <>
            {error ? (
              <Card>
                <Text style={ui.error}>{error}</Text>
                <Button label="Reintentar" variant="secondary" onPress={() => void reload()} />
              </Card>
            ) : null}

            <Card>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Escaneo</Text>
                <HelpHint
                  label="Escaneo"
                  text="Si el visitante no trae QR, verifica con la cédula: el registro queda en el mismo turno."
                />
              </View>
              <Button
                label="Escanear QR"
                icon={<ScanIcon color={colors.white} size={20} />}
                onPress={() => void openCamera()}
                disabled={busy}
              />
              <IdentityCheck request={request} onConfirmed={() => void loadActivity()} />
            </Card>

            {flash ? (
              <Card>
                <Text style={styles.flash}>{flash}</Text>
              </Card>
            ) : null}

            {scanError ? (
              <Card>
                <Text style={ui.error}>{scanError}</Text>
              </Card>
            ) : null}

            <Modal
              visible={cameraOpen}
              transparent
              animationType="fade"
              onRequestClose={() => setCameraOpen(false)}
            >
              <View style={styles.cameraBackdrop}>
                <View style={styles.cameraSheet}>
                  <Text style={styles.sheetTitle}>Escanear QR</Text>
                  <View style={styles.cameraWrap}>
                    <CameraView
                      style={styles.camera}
                      facing="back"
                      barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                      onBarcodeScanned={({ data }) => {
                        if (!scanned && !busy) {
                          setScanned(true);
                          void runScan(data);
                        }
                      }}
                    />
                    <View style={styles.aimFrame} pointerEvents="none" />
                  </View>
                  <Button label="Cancelar" variant="ghost" onPress={() => setCameraOpen(false)} />
                </View>
              </View>
            </Modal>

            <Modal
              visible={Boolean(popup)}
              transparent
              animationType="fade"
              onRequestClose={closePopup}
            >
              <Pressable style={styles.modalBackdrop} onPress={closePopup}>
                <View style={styles.modalCard}>
                  <Text style={styles.sheetTitle}>Sin registro</Text>
                  <Text style={ui.error}>{popup}</Text>
                  <Text style={ui.muted}>
                    Puedes intentar de nuevo con otro QR o con la cédula.
                  </Text>
                </View>
              </Pressable>
            </Modal>

            <Modal
              visible={Boolean(scanResult)}
              transparent
              animationType="fade"
              onRequestClose={resetScan}
            >
              <View style={styles.modalBackdrop}>
                <KeyboardAvoidingView
                  behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                  style={styles.modalKeyboard}
                >
                  <View style={styles.modalCard}>
                    {/* El resultado puede traer hasta diez acompañantes y la nota: los
                        datos hacen scroll y las acciones quedan fijas al pie de la hoja,
                        para decidir sin bajar. */}
                    <ScrollView
                      ref={modalScrollRef}
                      style={styles.modalScroll}
                      contentContainerStyle={styles.modalScrollContent}
                      keyboardShouldPersistTaps="handled"
                      automaticallyAdjustKeyboardInsets
                    >
                      {scanResult ? (
                        <Card>
                          <View style={styles.resultTop}>
                            <View style={styles.resultHeader}>
                              <Badge
                                label={scanResult.authorized ? 'Autorizado' : 'Denegado'}
                                tone={scanResult.authorized ? 'success' : 'danger'}
                              />
                              <Badge label={actionLabel(scanResult.action)} tone="info" />
                            </View>
                            {/* El cierre comparte la fila con las insignias: no gasta
                                una franja propia en la hoja. */}
                            <Pressable
                              style={styles.modalClose}
                              onPress={resetScan}
                              accessibilityRole="button"
                              accessibilityLabel="Cerrar"
                              hitSlop={12}
                            >
                              <Text style={styles.modalCloseText}>X</Text>
                            </Pressable>
                          </View>
                          <Text style={ui.heading}>
                            {scanResult.visitor.firstName} {scanResult.visitor.lastName}
                          </Text>
                          <DetailTable>
                            <DetailRow label="Documento" value={scanResult.visitor.document} />
                            {scanResult.vehiclePlate ? (
                              <DetailRow label="Vehículo" value={scanResult.vehiclePlate} />
                            ) : null}
                            <DetailRow label="Destino" value={scanResult.locationPath} />
                            <DetailRow
                              label="Acceso"
                              value={accessLabel(
                                scanResult.communityName,
                                scanResult.accessPointName,
                              )}
                            />
                            <DetailRow label="Autoriza" value={scanResult.authorizedByName} />
                            <DetailRow
                              label="Vigencia"
                              lines={formatValidityLines(
                                scanResult.schedule.validFrom,
                                scanResult.schedule.validUntil,
                              )}
                            />
                          </DetailTable>
                          {scanResult.companions.length > 0 ? (
                            <View style={styles.companions}>
                              <Text style={styles.companionsTitle}>
                                {scanResult.companions.length === 1
                                  ? 'Acompañante'
                                  : `Acompañantes (${scanResult.companions.length})`}
                              </Text>
                              {scanResult.companions.map((companion, index) => (
                                <Text
                                  key={`${companion.document}-${index}`}
                                  style={styles.companionLine}
                                >
                                  {companion.firstName} {companion.lastName} · Doc.{' '}
                                  {companion.document}
                                </Text>
                              ))}
                            </View>
                          ) : null}
                          {scanResult.authorized && scanResult.scanId && !decision ? (
                            <View style={styles.evidenceRow}>
                              <EvidenceCapture
                                token={session?.accessToken ?? ''}
                                scanId={scanResult.scanId}
                                kind="person"
                                label="Foto persona"
                              />
                              {scanResult.vehiclePlate ? (
                                <EvidenceCapture
                                  token={session?.accessToken ?? ''}
                                  scanId={scanResult.scanId}
                                  kind="vehicle"
                                  label="Foto vehículo"
                                />
                              ) : null}
                              <EvidenceCapture
                                token={session?.accessToken ?? ''}
                                scanId={scanResult.scanId}
                                kind="extra"
                                label="Foto extra"
                              />
                            </View>
                          ) : null}
                          {scanResult.reason ? (
                            <Text style={ui.error}>{reasonText(scanResult.reason)}</Text>
                          ) : null}

                          {scanResult.authorized && scanResult.scanId && !decision ? (
                            <>
                              <Field
                                label="Novedad / observación (opcional)"
                                value={note}
                                onChangeText={setNote}
                                placeholder="Ej.: ingresa con equipaje, el documento no coincide…"
                                multiline
                                maxLength={500}
                                onFocus={() => {
                                  // El campo vive al final de una hoja con scroll:
                                  // al abrir el teclado hay que bajar hasta él.
                                  setTimeout(
                                    () => modalScrollRef.current?.scrollToEnd({ animated: true }),
                                    250,
                                  );
                                }}
                              />
                              <Text style={ui.muted}>{note.length}/500</Text>
                            </>
                          ) : null}

                          {decision ? (
                            <Text style={ui.body}>
                              {decision.status === 'confirmed'
                                ? 'Acceso confirmado. La bitácora quedó actualizada.'
                                : 'Acceso rechazado. La bitácora quedó actualizada.'}
                            </Text>
                          ) : null}
                        </Card>
                      ) : null}
                    </ScrollView>
                    {/* Decidir no depende del scroll: los botones viven al pie de la
                        hoja, siempre a la vista. */}
                    {scanResult?.authorized && scanResult.scanId && !decision ? (
                      <View style={styles.modalActions}>
                        <Button
                          label={
                            scanResult.action === 'exit' ? 'Registrar salida' : 'Registrar entrada'
                          }
                          onPress={() => void onConfirm()}
                          loading={busy}
                        />
                        <Button
                          label="Denegar ingreso"
                          variant="danger"
                          onPress={() => void onReject()}
                          loading={busy}
                        />
                      </View>
                    ) : null}
                  </View>
                </KeyboardAvoidingView>
              </View>
            </Modal>

            <Text style={styles.sectionTitle}>
              Actividad del turno
              {activity.length > 0
                ? ` · ${activity.length} ${activity.length === 1 ? 'movimiento' : 'movimientos'}`
                : ''}
            </Text>

            {activityLoading && activity.length === 0 ? (
              <Text style={ui.muted}>Cargando movimientos…</Text>
            ) : null}
            {activityError ? (
              <>
                <Text style={ui.error}>{activityError}</Text>
                <Button
                  label="Reintentar"
                  variant="secondary"
                  onPress={() => void loadActivity()}
                />
              </>
            ) : null}
            {!activityLoading && !activityError && activity.length === 0 ? (
              <EmptyState
                title="Todavía no hay movimientos"
                message="Cada QR o cédula que registres en este turno va a aparecer aquí, con la hora."
              />
            ) : null}
            {activity.map((entry) => {
              const item = toActivityItem(entry);
              return (
                <View key={item.id} style={styles.activityRow}>
                  <View style={styles.resultHeader}>
                    <Badge label={item.movement} tone={item.tone} />
                    {item.visitor ? (
                      <Text style={styles.activityVisitor}>{item.visitor}</Text>
                    ) : null}
                  </View>
                  <Text style={ui.muted}>
                    {formatTime(item.createdAt)}
                    {item.document ? ` · Doc. ${item.document}` : ''}
                  </Text>
                  {item.destination ? <Text style={ui.muted}>{item.destination}</Text> : null}
                  {item.rule ? <Text style={ui.muted}>{item.rule}</Text> : null}
                  {item.companions.length > 0 ? (
                    <Text style={ui.muted}>
                      Acompañantes:{' '}
                      {item.companions
                        .map((companion) =>
                          companion.document
                            ? `${companion.name} (${companion.document})`
                            : companion.name,
                        )
                        .join(' · ')}
                    </Text>
                  ) : null}
                  {item.vehiclePlate ? (
                    <Text style={ui.muted}>Vehículo: {item.vehiclePlate}</Text>
                  ) : null}
                  {item.note ? <Text style={ui.muted}>Novedad: {item.note}</Text> : null}
                  {item.reason && item.reason !== item.note ? (
                    <Text style={ui.error}>{reasonText(item.reason)}</Text>
                  ) : null}
                </View>
              );
            })}
          </>
        )}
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  flash: {
    color: colors.success,
    fontSize: 16,
    fontWeight: '600',
  },
  resultTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: spacing.sm,
  },
  activityVisitor: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  activityRow: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  evidenceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    // Tres baldosas de 92: en pantallas angostas la tercera baja de línea en
    // vez de salirse de la tarjeta.
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  companions: {
    gap: 2,
    marginTop: spacing.xs,
  },
  companionsTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  companionLine: {
    color: colors.textMuted,
    fontSize: 15,
  },
  cameraBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.85)',
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  cameraSheet: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: '700',
  },
  cameraWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  camera: {
    // Cuadrada y a todo el ancho: el marco queda en el centro de la pantalla
    // en vez de una franja baja que obliga a apuntar de costado.
    width: '100%',
    aspectRatio: 1,
  },
  aimFrame: {
    position: 'absolute',
    width: '62%',
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    borderRadius: radius.lg,
  },
  modalBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.85)',
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
    maxHeight: '92%',
    overflow: 'hidden',
  },
  modalKeyboard: {
    flex: 1,
    justifyContent: 'center',
  },
  modalScroll: {
    flexShrink: 1,
  },
  modalScrollContent: {
    paddingBottom: spacing.xs,
  },
  modalActions: {
    gap: spacing.sm,
  },
  modalClose: {
    // 44x44: mínimo de área táctil reconocido por iOS/Android; `hitSlop` suma
    // margen extra sin gastar una franja visible mayor en la hoja.
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '700',
  },
});
