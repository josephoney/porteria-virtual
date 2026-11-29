import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { uploadScanPhoto } from '@/api/access';
import { loadCameraPrefs, saveCameraPrefs } from '@/lib/camera-prefs';
import { Button, ui } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * Captura opcional de evidencia para un escaneo. Si no hay permiso de cámara o
 * falla la subida, el ingreso sigue su curso: la foto es un extra, no un paso
 * obligatorio en la puerta.
 *
 * El disparador es compacto para que, junto al otro tipo de foto, quepa en una
 * sola línea y los botones de decisión no bajen de la pantalla.
 */
export function EvidenceCapture({
  token,
  scanId,
  kind,
  label,
}: {
  token: string;
  scanId: string;
  kind: 'person' | 'vehicle';
  label: string;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [flash, setFlash] = useState(false);
  const [muted, setMuted] = useState(false);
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
      setState('done');
      setOpen(false);
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error ? error.message : 'error_desconocido');
      console.warn('[evidence] upload failed', error);
    }
  }

  const done = state === 'done';

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => void openCamera()}
        style={({ pressed }) => [
          styles.trigger,
          done && styles.triggerDone,
          state === 'error' && styles.triggerError,
          pressed && styles.triggerPressed,
        ]}
      >
        <Text style={styles.triggerText} numberOfLines={1}>
          {done ? `${label} ✓` : label}
        </Text>
      </Pressable>
      {state === 'error' ? (
        <Text style={styles.error} numberOfLines={1}>
          {message}
        </Text>
      ) : null}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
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
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  trigger: {
    minHeight: 36,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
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
  triggerText: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: typography.tiny,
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
