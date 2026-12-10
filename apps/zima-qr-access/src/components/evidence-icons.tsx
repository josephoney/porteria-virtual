import Svg, { Circle, Path } from 'react-native-svg';

/**
 * Íconos de la evidencia fotográfica. Cada botón se lee como "cámara + sujeto":
 * la cámara es la acción y la persona, el carro o el signo más dicen qué se
 * retrata, sin depender de que el texto se lea de pie y con prisa en la puerta.
 *
 * Comparten el trazo de 1.8 sobre viewBox 24×24 de la barra inferior, así que
 * tampoco aquí hace falta una fuente de íconos.
 */
export interface EvidenceIconProps {
  color: string;
  size?: number;
}

function glyph(path: string, { color, size = 22 }: EvidenceIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={path}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CameraIcon(props: EvidenceIconProps) {
  const { color, size = 22 } = props;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 9.2A2.2 2.2 0 0 1 6.2 7h1.9l1.2-2h5.4l1.2 2h1.9A2.2 2.2 0 0 1 20 9.2v7.6a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 16.8z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={12.8} r={3.2} stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}

export function PersonIcon(props: EvidenceIconProps) {
  return glyph(
    'M12 11a2.9 2.9 0 1 0 0-5.8 2.9 2.9 0 0 0 0 5.8Z M5.8 20a6.2 6.2 0 0 1 12.4 0',
    props,
  );
}

export function PlusIcon(props: EvidenceIconProps) {
  return glyph('M12 6.5v11 M6.5 12h11', props);
}

export function CarIcon(props: EvidenceIconProps) {
  const { color, size = 22 } = props;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3.8 17v-3.4a1.4 1.4 0 0 1 1-1.3l1.7-.5 1.5-2.5a1.7 1.7 0 0 1 1.5-.9h5a1.7 1.7 0 0 1 1.5.9l1.5 2.5 1.7.5a1.4 1.4 0 0 1 1 1.3V17"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={7.6} cy={17.4} r={1.7} stroke={color} strokeWidth={1.8} />
      <Circle cx={16.4} cy={17.4} r={1.7} stroke={color} strokeWidth={1.8} />
      <Path d="M9.3 17.4h5.4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}
