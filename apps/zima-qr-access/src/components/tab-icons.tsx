import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * Íconos de la barra inferior. Se dibujan con `react-native-svg`, que ya es
 * dependencia de la app (lo usa el QR), en vez de sumar `@expo/vector-icons`:
 * son cinco trazos y así el APK no crece por una fuente de íconos completa.
 *
 * Todos comparten viewBox 24×24, trazo de 1.8 y color heredado por prop para
 * que el estado activo lo resuelva la barra, no el ícono.
 */
export interface TabIconProps {
  color: string;
  size?: number;
}

function glyph(path: string, { color, size = 24 }: TabIconProps) {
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

export function HomeIcon(props: TabIconProps) {
  return glyph('M4 10.6 12 4l8 6.6V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z M9.6 21v-5.4h4.8V21', props);
}

export function ShiftIcon(props: TabIconProps) {
  return glyph('M12 3.6a8.4 8.4 0 1 0 0 16.8 8.4 8.4 0 0 0 0-16.8Z M12 7.6V12l3 2', props);
}

export function ScanIcon(props: TabIconProps) {
  return glyph(
    'M4 9V5.8A1.8 1.8 0 0 1 5.8 4H9 M15 4h3.2A1.8 1.8 0 0 1 20 5.8V9 M20 15v3.2a1.8 1.8 0 0 1-1.8 1.8H15 M9 20H5.8A1.8 1.8 0 0 1 4 18.2V15 M4.6 12h14.8',
    props,
  );
}

export function ChatIcon(props: TabIconProps) {
  return glyph(
    'M4.6 6.2A1.6 1.6 0 0 1 6.2 4.6h11.6a1.6 1.6 0 0 1 1.6 1.6v8.2a1.6 1.6 0 0 1-1.6 1.6h-6.4L6.2 20v-4a1.6 1.6 0 0 1-1.6-1.6z',
    props,
  );
}

export function UnitIcon(props: TabIconProps) {
  return (
    <Svg width={props.size ?? 24} height={props.size ?? 24} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 20.4V6.2L11 3.2v17.2 M11 20.4h9V10l-6-2.8"
        stroke={props.color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect x={6.6} y={9} width={1.6} height={1.6} rx={0.4} fill={props.color} />
      <Rect x={6.6} y={13} width={1.6} height={1.6} rx={0.4} fill={props.color} />
      <Rect x={14} y={13.4} width={1.6} height={1.6} rx={0.4} fill={props.color} />
    </Svg>
  );
}

export function BellIcon(props: TabIconProps) {
  return glyph('M18 15.6V11a6 6 0 1 0-12 0v4.6L4.4 18h15.2z M10 21h4', props);
}

export function LogoutIcon(props: TabIconProps) {
  return glyph(
    'M14.5 8.2V5.6A1.6 1.6 0 0 0 12.9 4H6.6A1.6 1.6 0 0 0 5 5.6v12.8A1.6 1.6 0 0 0 6.6 20h6.3a1.6 1.6 0 0 0 1.6-1.6v-2.6 M10 12h9.4 M16.6 9.2 19.4 12l-2.8 2.8',
    props,
  );
}

export function PanicIcon(props: TabIconProps) {
  return (
    <Svg width={props.size ?? 24} height={props.size ?? 24} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={8.6} stroke={props.color} strokeWidth={1.8} />
      <Path d="M12 7.6v5.2" stroke={props.color} strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx={12} cy={16.2} r={1.1} fill={props.color} />
    </Svg>
  );
}

/**
 * Marca de QR: tres cuadros de localización y unos módulos sueltos. Se usa en
 * los botones que comparten el pase, no en la barra inferior.
 */
export function QrIcon(props: TabIconProps) {
  const { color, size = 24 } = props;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3.6} y={3.6} width={6.6} height={6.6} rx={1.4} stroke={color} strokeWidth={1.8} />
      <Rect x={13.8} y={3.6} width={6.6} height={6.6} rx={1.4} stroke={color} strokeWidth={1.8} />
      <Rect x={3.6} y={13.8} width={6.6} height={6.6} rx={1.4} stroke={color} strokeWidth={1.8} />
      <Rect x={5.8} y={5.8} width={2.2} height={2.2} rx={0.5} fill={color} />
      <Rect x={16} y={5.8} width={2.2} height={2.2} rx={0.5} fill={color} />
      <Rect x={5.8} y={16} width={2.2} height={2.2} rx={0.5} fill={color} />
      <Rect x={13.8} y={13.8} width={2.6} height={2.6} rx={0.6} fill={color} />
      <Rect x={18} y={13.8} width={2.4} height={2.6} rx={0.6} fill={color} />
      <Rect x={13.8} y={18} width={2.4} height={2.4} rx={0.6} fill={color} />
      <Rect x={18.4} y={18.4} width={2} height={2} rx={0.5} fill={color} />
    </Svg>
  );
}
