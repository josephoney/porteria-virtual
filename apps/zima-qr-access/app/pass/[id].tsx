import type { PassStatus, PassTicketTone } from '@porteria/shared';
import { passTicketState } from '@porteria/shared';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';

import type { PassWithPath } from '@/api/passes';
import { useAuth } from '@/auth/AuthContext';
import { homeForRole, modeForRole } from '@/auth/roles';
import { QrIcon } from '@/components/tab-icons';
import { Badge, Button, Card, LoadingView, Screen, ui } from '@/components/ui';
import { errorMessage } from '@/lib/errors';
import { formatDateTime, formatValidity } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';

function finalMessage(status: PassStatus): string {
  switch (status) {
    case 'used':
      return 'Este pase ya fue utilizado.';
    case 'revoked':
      return 'Este pase fue revocado.';
    case 'expired':
      return 'Este pase expiró.';
    default:
      return '';
  }
}

const TICKET_TONE_BACKGROUNDS: Record<PassTicketTone, string> = {
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
  neutral: colors.surfaceElevated,
};

const TICKET_TONE_TEXT: Record<PassTicketTone, string> = {
  success: colors.background,
  warning: colors.background,
  danger: colors.background,
  neutral: colors.text,
};

export default function PassDetailScreen() {
  const { session, request } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string | string[];
    shareUrl?: string | string[];
  }>();

  const passId = Array.isArray(params.id) ? params.id[0] : params.id;
  const initialShareUrl = Array.isArray(params.shareUrl) ? params.shareUrl[0] : params.shareUrl;

  const [pass, setPass] = useState<PassWithPath | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(initialShareUrl ?? null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  const loadPass = useCallback(async () => {
    if (!passId) return;
    try {
      const row = await request<PassWithPath>(`/api/passes/${passId}`);
      setPass(row);
      // El detalle reconstruye el link con el token cifrado: compartir un pase
      // ya creado no tiene que regenerar nada ni romper el link anterior.
      if (row.shareUrl) setShareUrl(row.shareUrl);
      setError(null);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [request, passId]);

  useFocusEffect(
    useCallback(() => {
      void loadPass();
    }, [loadPass]),
  );

  const isActive = pass?.status === 'active';
  const paused = Boolean(pass?.qrPausedAt);

  const reactivate = useCallback(async () => {
    if (!passId) return;
    setActing(true);
    try {
      await request(`/api/passes/${passId}/resume`, { method: 'POST' });
      await loadPass();
    } catch (reactivateError) {
      Alert.alert('No se pudo reactivar el QR', errorMessage(reactivateError));
    } finally {
      setActing(false);
    }
  }, [request, passId, loadPass]);

  if (!session) {
    return <Redirect href="/" />;
  }
  if (modeForRole(session.activeMembership.role) !== 'resident') {
    return <Redirect href={homeForRole(session.activeMembership.role)} />;
  }

  if (loading) {
    return <LoadingView message="Cargando pase…" />;
  }

  if (!pass) {
    return (
      <Screen>
        <Card>
          <Text style={ui.heading}>No pudimos cargar el pase</Text>
          <Text style={ui.muted}>{error ?? 'Intenta de nuevo.'}</Text>
        </Card>
        <Button label="Reintentar" onPress={() => void loadPass()} />
        <Button label="Volver" variant="ghost" onPress={() => router.back()} />
      </Screen>
    );
  }

  const regenerate = async (): Promise<string> => {
    const result = await request<{ shareUrl: string; linkExpiresAt: string }>(
      `/api/passes/${passId}/regenerate-link`,
      { method: 'POST' },
    );
    setShareUrl(result.shareUrl);
    return result.shareUrl;
  };

  const confirmRegenerate = () =>
    new Promise<string | null>((resolve) => {
      Alert.alert(
        'Generar link',
        'Este pase no tiene un link vigente. Si generas uno nuevo, el link que compartiste antes dejará de funcionar. ¿Continuar?',
        [
          { text: 'Cancelar', style: 'cancel', onPress: () => resolve(null) },
          {
            text: 'Generar',
            onPress: () => {
              void (async () => {
                try {
                  resolve(await regenerate());
                } catch (regenerateError) {
                  Alert.alert('Error', errorMessage(regenerateError));
                  resolve(null);
                }
              })();
            },
          },
        ],
      );
    });

  const ensureShareUrl = async (): Promise<string | null> => {
    if (shareUrl) return shareUrl;
    return confirmRegenerate();
  };

  const onShare = async () => {
    const url = await ensureShareUrl();
    if (!url) return;

    const authorizer = session.user.name?.trim();
    const visitor = `${pass.visitorFirstName} ${pass.visitorLastName}`.trim();
    // El path llega jerárquico ("Torre A / Piso 1 / A-101"): dentro de una
    // frase se lee mejor con espacios.
    const place = pass.locationPath.replace(/\s*\/\s*/g, ' ').trim();
    const sentence = authorizer
      ? `${authorizer} autoriza a ${visitor} a ingresar a ${place}.`
      : `${visitor} tiene un pase para ingresar a ${place}.`;

    await Share.share({
      message: `${sentence} Abre el link: ${url}`,
      title: 'Pase de visitante',
    });
  };

  const onRevoke = () => {
    Alert.alert('Revocar pase', 'El visitante ya no podrá ingresar. ¿Confirmas?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Revocar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setActing(true);
            try {
              await request(`/api/passes/${passId}/revoke`, { method: 'POST' });
              await loadPass();
            } catch (revokeError) {
              Alert.alert('Error', errorMessage(revokeError));
            } finally {
              setActing(false);
            }
          })();
        },
      },
    ]);
  };

  const onRegenerate = () => {
    Alert.alert(
      'Regenerar link',
      'El link anterior dejará de funcionar y el dispositivo vinculado se libera. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Regenerar',
          onPress: () => {
            void (async () => {
              setActing(true);
              try {
                await regenerate();
                Alert.alert('Link regenerado', 'Ya puedes compartir el nuevo link.');
              } catch (regenerateError) {
                Alert.alert('Error', errorMessage(regenerateError));
              } finally {
                setActing(false);
              }
            })();
          },
        },
      ],
    );
  };

  const ticket = passTicketState(pass);

  // El encabezado nativo ya dice "Pase": el aire extra solo empujaba la tarjeta
  // lejos de él, así que esta pantalla arranca pegada al encabezado.
  return (
    <Screen topPadding={0}>
      <Card>
        <View style={styles.header}>
          <Text style={ui.heading}>
            {pass.visitorFirstName} {pass.visitorLastName}
          </Text>
        </View>
        <Text style={ui.muted}>Documento {pass.visitorDocument}</Text>
        <Text style={ui.muted}>{pass.locationPath}</Text>
        <View style={styles.badges}>
          <Badge
            label={pass.type === 'entry_only' ? 'Solo entrada' : 'Entrada y salida'}
            tone="info"
          />
        </View>
        <Text style={ui.muted}>
          {pass.rule?.summary ?? formatValidity(pass.validFrom, pass.validUntil)}
        </Text>
        {!pass.rule && pass.timeFrom && pass.timeTo ? (
          <Text style={ui.muted}>
            Horario diario {pass.timeFrom.slice(0, 5)}–{pass.timeTo.slice(0, 5)}
          </Text>
        ) : null}
        {pass.vehiclePlate ? <Text style={ui.muted}>Vehículo {pass.vehiclePlate}</Text> : null}
        {pass.companions.length > 0 ? (
          <View style={styles.companions}>
            <Text style={styles.companionTitle}>
              {pass.companions.length === 1 ? 'Acompañante' : 'Acompañantes'}
            </Text>
            {pass.companions.map((companion, index) => (
              <Text key={`${companion.document}-${index}`} style={ui.muted}>
                {companion.firstName} {companion.lastName} · Doc. {companion.document}
              </Text>
            ))}
          </View>
        ) : null}
        {pass.accesses && pass.accesses.length > 0 ? (
          <View style={styles.companions}>
            <Text style={styles.companionTitle}>Ingresos y salidas</Text>
            {pass.accesses.map((access, index) => (
              <Text key={`${access.at}-${index}`} style={ui.muted}>
                {access.action === 'entry' ? 'Ingreso' : 'Salida'} · {formatDateTime(access.at)}
              </Text>
            ))}
          </View>
        ) : null}
        <Text style={ui.muted}>Link válido hasta {formatDateTime(pass.linkExpiresAt)}</Text>
      </Card>

      <View style={[styles.ticketState, { backgroundColor: TICKET_TONE_BACKGROUNDS[ticket.tone] }]}>
        <Text style={[styles.ticketIcon, { color: TICKET_TONE_TEXT[ticket.tone] }]}>
          {ticket.icon}
        </Text>
        <View style={styles.ticketText}>
          <Text style={[ui.heading, { color: TICKET_TONE_TEXT[ticket.tone] }]}>{ticket.label}</Text>
          <Text style={[ui.muted, { color: TICKET_TONE_TEXT[ticket.tone], opacity: 0.78 }]}>
            {ticket.detail}
          </Text>
        </View>
      </View>

      {paused ? (
        <Card>
          <Text style={ui.sectionTitle}>QR pausado</Text>
          <Text style={ui.muted}>
            El guardia denegó el ingreso. Mientras siga pausado, tu invitado no puede entrar:
            reactívalo para permitir un nuevo intento.
          </Text>
          <Button label="Reactivar QR" onPress={() => void reactivate()} loading={acting} />
        </Card>
      ) : null}

      {!isActive ? (
        <Card>
          <Text style={ui.sectionTitle}>{finalMessage(pass.status)}</Text>
          <Text style={ui.muted}>
            {pass.presenceState === 'inside'
              ? 'El visitante figura dentro de la comunidad.'
              : 'El pase ya no está activo.'}
          </Text>
        </Card>
      ) : null}

      {isActive ? (
        <>
          {/* El QR lo muestra el invitado: acá se comparte el link, y la hoja del
              sistema ya permite copiarlo. */}
          <Button
            label="Compartir QR"
            icon={<QrIcon color={colors.white} size={20} />}
            onPress={() => void onShare()}
            disabled={acting}
          />
          <Button label="Revocar pase" variant="danger" onPress={onRevoke} loading={acting} />
        </>
      ) : null}

      {/* Con el pase cerrado el servidor rechaza la regeneración: el botón solo
          existe mientras haya algo que regenerar. */}
      {isActive ? (
        <Button label="Regenerar link" variant="ghost" onPress={onRegenerate} disabled={acting} />
      ) : null}
      <Button label="Volver" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
    marginVertical: spacing.xs,
  },
  companions: {
    gap: 2,
    marginTop: spacing.xs,
  },
  companionTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  ticketState: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
  },
  ticketIcon: {
    fontSize: 28,
    fontWeight: '700',
  },
  ticketText: {
    flex: 1,
    gap: 2,
  },
});
