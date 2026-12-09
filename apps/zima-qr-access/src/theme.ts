export const colors = {
  background: '#0B1220',
  surface: '#151E31',
  surfaceElevated: '#1C2840',
  border: '#25324A',
  primary: '#6D8DFF',
  primaryPressed: '#5473E8',
  text: '#E8EDF7',
  // #8A97B1 sobre background, surface y surfaceElevated da entre 5.0:1 y 6.4:1:
  // pasa AA en los tres fondos, así que no hay que aclararlo más.
  textMuted: '#8A97B1',
  success: '#39C27F',
  warning: '#F2B84B',
  danger: '#F26D6D',
  white: '#FFFFFF',
  black: '#000000',
  authInput: '#E8F0FF',
  authInputText: '#0B1220',
  authInputBorder: '#C9D8F0',
  authInputPlaceholder: '#5D6B85',
  authCard: 'rgba(12, 22, 45, 0.86)',
  authLine: '#8FA6FF',
  authWave: '#3F58FF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
} as const;

export const typography = {
  title: 28,
  heading: 22,
  body: 16,
  // El público incluye personas mayores: el texto secundario no baja de 15 y las
  // etiquetas de estado no bajan de 12, aunque antes eran 13 y 11.
  small: 15,
  tiny: 12,
} as const;

/**
 * Medidas de toque. Un control por debajo de `touchTarget` no se puede tocar
 * con confianza de pie, con una mano o con temblor.
 */
export const layout = {
  touchTarget: 48,
  primaryAction: 52,
  tabBar: 64,
  header: 56,
} as const;
