import type { InstallPromptState } from './install.types';

/** En nativo la app ya está instalada: no hay nada que ofrecer. */
const NADA_QUE_OFRECER: InstallPromptState = {
  visible: false,
  canPrompt: false,
  platform: null,
  promptInstall: async () => {},
  dismiss: () => {},
};

export function useInstallPrompt(): InstallPromptState {
  return NADA_QUE_OFRECER;
}
