import { Share } from 'react-native';

import type { ShareTextInput } from './share.types';

/**
 * Abre la hoja de compartir del sistema con un texto.
 *
 * En web este archivo no se usa: Metro resuelve `share.web.ts`, porque
 * `react-native-web` no implementa `Share` ("Share is not supported in this
 * browser").
 */
export async function shareText(input: ShareTextInput): Promise<void> {
  await Share.share({ message: input.message, title: input.title });
}
