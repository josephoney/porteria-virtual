/**
 * Forma compartida del aviso de instalación. Vive aparte porque `tsc` resuelve
 * la versión nativa y Metro la web: sin este contrato las dos firmas se
 * desincronizan sin que nadie lo note.
 */
export interface InstallPromptState {
  /** Hay algo útil que decir: no está instalada, no se descartó y el navegador lo soporta. */
  visible: boolean;
  /** El navegador puede abrir su propio diálogo de instalación (`beforeinstallprompt`). */
  canPrompt: boolean;
  /** Donde no hay diálogo, hay instrucciones manuales distintas por plataforma. */
  platform: 'ios' | 'android' | 'desktop' | null;
  promptInstall: () => Promise<void>;
  dismiss: () => void;
}
