import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import type { InstallPromptState } from './install.types';

/**
 * `beforeinstallprompt` es la señal de Chrome/Edge/Android de que la app cumple
 * los requisitos del manifiesto. El navegador la captura con `preventDefault()`
 * y recién después la ofrece desde un botón propio.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'zima.install.dismissed';

/*
 * El evento vive en el módulo y no en el hook. Se dispara una sola vez por
 * carga de página, y la pantalla que lo escucha (el login) se desmonta al
 * entrar a la app: con el estado dentro del hook, el aviso se veía en el login
 * una vez y no volvía a aparecer en la portada del residente. Registrado al
 * importar el módulo, tampoco se pierde si el evento llega antes de que React
 * monte.
 */
interface InstallStore {
  event: BeforeInstallPromptEvent | null;
  installed: boolean;
}

const store: InstallStore = { event: null, installed: false };

const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version += 1;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getVersion = () => version;
const getZero = () => 0;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event: Event) => {
    // Sin esto el navegador muestra su propio cartel cuando le parece.
    event.preventDefault();
    store.event = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    store.event = null;
    store.installed = true;
    emit();
  });
}

function isStandalone(): boolean {
  if (window.matchMedia('(display-mode: standalone)').matches) return true;
  // Safari viejo no reporta `display-mode`; expone esto.
  return (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function detectPlatform(): InstallPromptState['platform'] {
  const ua = window.navigator.userAgent;
  // iPadOS 13+ se identifica como Mac: el número de puntos táctiles lo delata.
  const isIos =
    /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1);
  if (isIos) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}

function wasDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    // Modo privado con almacenamiento bloqueado: se muestra igual, no se recuerda.
    return false;
  }
}

export function useInstallPrompt(): InstallPromptState {
  // El contador de versión fuerza el re-render; el contenido se lee del store.
  useSyncExternalStore(subscribe, getVersion, getZero);
  const [platform, setPlatform] = useState<InstallPromptState['platform']>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // Instalada (o abierta desde el ícono): no hay nada que ofrecer.
    if (isStandalone()) {
      store.installed = true;
      return;
    }
    setPlatform(detectPlatform());
    setDismissed(wasDismissed());
  }, []);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Sin almacenamiento el aviso volverá en la próxima visita; es aceptable.
    }
  }, []);

  const promptInstall = useCallback(async () => {
    const event = store.event;
    if (!event) return;
    await event.prompt();
    const { outcome } = await event.userChoice;
    // El evento es de un solo uso: se descarta aunque el usuario cancele.
    store.event = null;
    emit();
    if (outcome === 'accepted') dismiss();
  }, [dismiss]);

  const installEvent = store.event;
  const canPrompt = installEvent !== null;
  // Sin diálogo nativo igual sirve la instrucción manual en iOS y Android; en
  // escritorio no: la barra de direcciones ya ofrece instalar.
  const hasSomethingToSay = canPrompt || platform === 'ios' || platform === 'android';

  return {
    visible: !dismissed && !store.installed && platform !== null && hasSomethingToSay,
    canPrompt,
    platform,
    promptInstall,
    dismiss,
  };
}
