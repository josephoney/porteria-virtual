import * as SecureStore from 'expo-secure-store';

export interface CameraPrefs {
  flash: boolean;
  muted: boolean;
}

const KEY = 'camera.prefs.v1';
const DEFAULTS: CameraPrefs = { flash: false, muted: false };

/**
 * Preferencias de la cámara de evidencia. Se guardan en el dispositivo para que
 * el guardia no tenga que apagar el flash o el sonido en cada foto: el último
 * ajuste queda para las capturas siguientes, incluso después de cerrar la app.
 *
 * La caché en memoria hace que las dos cámaras del mismo escaneo (persona y
 * vehículo) compartan el valor sin esperar al almacenamiento.
 */
let cache: CameraPrefs | null = null;

export async function loadCameraPrefs(): Promise<CameraPrefs> {
  if (cache) return cache;
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CameraPrefs>;
      cache = {
        flash: parsed.flash === true,
        muted: parsed.muted === true,
      };
      return cache;
    }
  } catch {
    // Si el almacenamiento falla, se usan los valores por defecto.
  }
  cache = { ...DEFAULTS };
  return cache;
}

export async function saveCameraPrefs(prefs: CameraPrefs): Promise<void> {
  cache = { ...prefs };
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(cache));
  } catch {
    // La preferencia queda en memoria para esta sesión.
  }
}
