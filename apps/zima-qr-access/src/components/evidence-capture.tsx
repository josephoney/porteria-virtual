import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { uploadScanPhoto } from '@/api/access';
import { Button, ui } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

/**
 * Captura opcional de evidencia para un escaneo. Si no hay permiso de cámara o
 * falla la subida, el ingreso sigue su curso: la foto es un extra, no un paso
 * obligatorio en la puerta.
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
  const cameraRef = useRef<CameraView>(null);

  async function openCamera() {
    if (!permission?.granted) {
      const next = await requestPermission();
      if (!next.granted) {
        setState('error');
        setMessage('Sin permiso de cámara.');
        return;
      }
    }
    setOpen(true);
  }

  async function capture() {
    setState('saving');
    setMessage('');
    try {
      const picture = await cameraRef.current?.takePictureAsync({ quality: 0.35, base64: true });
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

  return (
    <View style={styles.wrap}>
      <Button
        label={state === 'done' ? `${label} · lista` : label}
        variant={state === 'error' ? 'danger' : 'secondary'}
        onPress={() => void openCamera()}
      />
      {state === 'error' ? (
        <Text style={ui.error}>No se pudo guardar la foto ({message}); el ingreso continúa.</Text>
      ) : null}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.card}>
            <CameraView ref={cameraRef} style={styles.camera} facing="back" />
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
    gap: spacing.xs,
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
    height: 420,
    width: '100%',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
  },
});
