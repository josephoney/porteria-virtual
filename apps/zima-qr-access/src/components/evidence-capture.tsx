import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { uploadScanPhoto } from '@/api/access';
import { ApiError } from '@/api/client';
import { CameraIcon, CarIcon, PersonIcon, PlusIcon } from '@/components/evidence-icons';
import { loadCameraPrefs, saveCameraPrefs } from '@/lib/camera-prefs';
import { Button } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme';

/** Ancho y alto de la baldosa: cuadrada, no una píldora que se estira. */
const TILE = 92;

/** Los íconos ocupan la baldosa: se leen de lejos, con el teléfono a media mano. */
const TILE_ICON = 36;

/** Fotos extra que caben en un escaneo, además de la persona y el vehículo. */
const EXTRA_MAX = 3;

/**
 * Captura opcional de evidencia para un escaneo. Si no hay permiso de cámara o
 * falla la subida, el ingreso sigue su curso: la foto es un extra, no un paso
 * obligatorio en la puerta.
 *
 * El disparador es una baldosa cuadrada que se lee por el dibujo: cámara +
 * persona, cámara + carro o cámara + más. Sin etiqueta escrita, en la puerta se
 * reconoce de un vistazo y la fila cabe con las tres opciones.
 *
 * Persona y vehículo guardan una sola foto (recapturar la reemplaza). La
 * baldosa extra suma hasta tres y muestra con puntos cuántas van.
 */
export function EvidenceCapture({
  token,
  scanId,
  kind,
  label,
}: {
  token: string;
  scanId: string;
  kind: 'person' | 'vehicle' | 'extra';
  label: string;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [flash, setFlash] = useState(false);
  const [muted, setMuted] = useState(false);
  /** Fotos extra ya subidas; persona y vehículo no lo usan. */
  const [taken, setTaken] = useState(0);
  const cameraRef = useRef<CameraView>(null);

  async function openCamera() {
    // El último ajuste manda: se relee al abrir para que las dos cámaras del
    // escaneo compartan flash y sonido.
    const prefs = await loadCameraPrefs();
    setFlash(prefs.flash);
    setMuted(prefs.muted);

    if (!permission?.granted) {
      const next = await requestPermission();
      if (!next.granted) {
        setState('error');
        setMessage('sin permiso de cámara');
        return;
      }
    }
    setOpen(true);
  }

  function toggleFlash() {
    setFlash((value) => {
      void saveCameraPrefs({ flash: !value, muted });
      return !value;
    });
  }

  function toggleMuted() {
    setMuted((value) => {
      void saveCameraPrefs({ flash, muted: !value });
      return !value;
    });
  }

  async function capture() {
    setState('saving');
    setMessage('');
    try {
      const picture = await cameraRef.current?.takePictureAsync({
        quality: 0.35,
        base64: true,
        // `mute` solo aplica a video; el obturador se controla por opción.
        shutterSound: !muted,
      });
      if (!picture?.base64) throw new Error('no_photo');
      await uploadScanPhoto(token, scanId, kind, picture.base64);
      if (kind === 'extra') {
        // Cada captura suma: la anterior se queda donde estaba.
        setTaken(taken + 1);
        setState('idle');
      } else {
        setState('done');
      }
      setOpen(false);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'extra_photos_limit') {
        // El servidor es la cuenta buena: si el escaneo ya tiene tres, la
        // baldosa queda llena sin gritar un error que no es del guardia.
        setTaken(EXTRA_MAX);
        setState('idle');
        setOpen(false);
        return;
      }
      setState('error');
      setMessage(error instanceof Error ? error.message : 'error_desconocido');
      console.warn('[evidence] upload failed', error);
    }
  }

  const isExtra = kind === 'extra';
  const done = state === 'done';
  const atLimit = isExtra && taken >= EXTRA_MAX;
  const marked = done || (isExtra && taken > 0);
  const iconColor = marked ? colors.success : colors.text;
  const SubjectIcon = kind === 'vehicle' ? CarIcon : isExtra ? PlusIcon : PersonIcon;
  const hint = isExtra
    ? atLimit
      ? `Este escaneo ya tiene ${EXTRA_MAX} fotos extra`
      : `Suma una foto de evidencia (${taken} de ${EXTRA_MAX})`
    : 'Abre la cámara para tomar la foto; si repites, la reemplaza';

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        accessibilityState={{ disabled: atLimit }}
        disabled={atLimit}
        onPress={() => void openCamera()}
        style={({ pressed }) => [
          styles.trigger,
          marked && styles.triggerDone,
          state === 'error' && styles.triggerError,
          atLimit && styles.triggerLimit,
          pressed && styles.triggerPressed,
        ]}
      >
        <View style={styles.triggerIcons}>
          <CameraIcon color={iconColor} size={TILE_ICON} />
          <SubjectIcon color={iconColor} size={TILE_ICON} />
        </View>
        {isExtra ? (
          <View style={styles.dots}>
            {Array.from({ length: EXTRA_MAX }, (_, index) => (
              <View key={index} style={[styles.dot, index < taken && styles.dotFilled]} />
            ))}
          </View>
        ) : null}
      </Pressable>
      {state === 'error' ? (
        <Text style={styles.error} numberOfLines={2}>
          {message}
        </Text>
      ) : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.card}>
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing="back"
              flash={flash ? 'on' : 'off'}
            />
            <View style={styles.controls}>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: flash }}
                onPress={toggleFlash}
                style={[styles.control, flash && styles.controlOn]}
              >
                <Text style={styles.controlText}>Flash {flash ? 'on' : 'off'}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: muted }}
                onPress={toggleMuted}
                style={[styles.control, muted && styles.controlOn]}
              >
                <Text style={styles.controlText}>Sonido {muted ? 'off' : 'on'}</Text>
              </Pressable>
            </View>
            <View style={styles.actions}>
              <Button label="Cancelar" variant="secondary" onPress={() => setOpen(false)} />
              <Button
                label="Capturar"
                onPress={() => void capture()}
                loading={state === 'saving'}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  trigger: {
    width: TILE,
    minHeight: TILE,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
  },
  triggerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  triggerPressed: {
    opacity: 0.75,
  },
  triggerDone: {
    borderColor: colors.success,
  },
  triggerError: {
    borderColor: colors.danger,
  },
  triggerLimit: {
    opacity: 0.45,
  },
  dots: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dotFilled: {
    borderColor: colors.success,
    backgroundColor: colors.success,
  },
  error: {
    width: TILE,
    color: colors.danger,
    fontSize: typography.tiny,
    textAlign: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  camera: {
    height: 380,
    width: '100%',
  },
  controls: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  control: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  controlOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  controlText: {
    color: colors.text,
    fontSize: typography.small,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
  },
});
