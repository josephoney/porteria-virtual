import { useCallback, useEffect, useState } from 'react';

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
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [platform, setPlatform] = useState<InstallPromptState['platform']>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // Instalada (o abierta desde el ícono): no hay nada que ofrecer.
    if (isStandalone()) return;

    setPlatform(detectPlatform());
    setDismissed(wasDismissed());

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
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
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    // El evento es de un solo uso: se descarta pase lo que pase.
    setInstallEvent(null);
    if (outcome === 'accepted') dismiss();
  }, [installEvent, dismiss]);

  const canPrompt = installEvent !== null;
  // Sin diálogo nativo igual sirve la instrucción manual en iOS y Android; en
  // escritorio no: la barra de direcciones ya ofrece instalar.
  const hasSomethingToSay = canPrompt || platform === 'ios' || platform === 'android';

  return {
    visible: !dismissed && platform !== null && hasSomethingToSay,
    canPrompt,
    platform,
    promptInstall,
    dismiss,
  };
}
