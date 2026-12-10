import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * Íconos de las acciones de escaneo del guardia. Van al lado de la etiqueta de
 * los botones —"Escanear QR", "Escanear cédula", "Ingresar cédula"— para que la
 * hoja se lea de un vistazo sin perder el texto que ya conoce el guardia.
 *
 * Comparten viewBox 24×24 y trazo de 1.8 con la barra inferior y con la
 * evidencia, y se dibujan con `react-native-svg` en vez de una fuente de íconos.
 */
export interface ScanActionIconProps {
  color: string;
  size?: number;
}

/** Cédula: tarjeta con foto y renglones de datos. */
export function IdCardIcon({ color, size = 20 }: ScanActionIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={5.6} width={18} height={12.8} rx={2.2} stroke={color} strokeWidth={1.8} />
      <Circle cx={7.8} cy={10.4} r={1.5} stroke={color} strokeWidth={1.8} />
      <Path
        d="M5.6 14.9c.6-1 1.4-1.5 2.2-1.5s1.6.5 2.2 1.5"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12.8 9.7h5 M12.8 12.3h5 M12.8 14.9h3.2"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Escribir la cédula a mano: teclado numérico. */
export function KeypadIcon({ color, size = 20 }: ScanActionIconProps) {
  const keys = [
    { cx: 8, cy: 9.6 },
    { cx: 12, cy: 9.6 },
    { cx: 16, cy: 9.6 },
    { cx: 8, cy: 13.2 },
    { cx: 12, cy: 13.2 },
    { cx: 16, cy: 13.2 },
  ];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={4.8} width={18} height={14.4} rx={2.2} stroke={color} strokeWidth={1.8} />
      {keys.map((key) => (
        <Circle key={`${key.cx}-${key.cy}`} cx={key.cx} cy={key.cy} r={1} fill={color} />
      ))}
      <Path d="M8.6 16.4h6.8" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}
