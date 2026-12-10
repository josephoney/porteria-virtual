import type { ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

/**
 * Íconos del clima de la tarjeta de Inicio.
 *
 * Mismo trazo y viewBox 24×24 que la barra inferior y la evidencia: para seis
 * glifos no hace falta una fuente ni imágenes, y el color sale del tema.
 */
export interface WeatherIconProps {
  /** Código WMO que tradujo la API. */
  code: number;
  isDay: boolean;
  color: string;
  size?: number;
}

function Frame({ size, children }: { size: number; children: ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {children}
    </Svg>
  );
}

function Line({ d, color }: { d: string; color: string }) {
  return (
    <Path d={d} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  );
}

const SUN_RAYS =
  'M12 3v2.1 M12 18.9V21 M3 12h2.1 M18.9 12H21 M5.7 5.7l1.5 1.5 M16.8 16.8l1.5 1.5 M18.3 5.7l-1.5 1.5 M7.2 16.8l-1.5 1.5';

const CLOUD = 'M7.2 16.8h9.7a3.3 3.3 0 0 0 .3-6.6 4.6 4.6 0 0 0-8.8-.4 3.1 3.1 0 0 0-1.2 7Z';

function Sun({ color, size }: { color: string; size: number }) {
  return (
    <Frame size={size}>
      <Circle cx={12} cy={12} r={4.3} stroke={color} strokeWidth={1.8} />
      <Line d={SUN_RAYS} color={color} />
    </Frame>
  );
}

function Moon({ color, size }: { color: string; size: number }) {
  return (
    <Frame size={size}>
      <Line d="M20 14.6a8.2 8.2 0 0 1-10.6-10.5 8.4 8.4 0 1 0 10.6 10.5Z" color={color} />
    </Frame>
  );
}

function Cloud({ color, size }: { color: string; size: number }) {
  return (
    <Frame size={size}>
      <Line d={CLOUD} color={color} />
    </Frame>
  );
}

/** Sol o luna asomando arriba a la izquierda, nube abajo a la derecha. */
function Partly({ isDay, color, size }: { isDay: boolean; color: string; size: number }) {
  return (
    <Frame size={size}>
      {isDay ? (
        <>
          <Circle cx={8.6} cy={8.4} r={2.7} stroke={color} strokeWidth={1.8} />
          <Line
            d="M8.6 3.4v1.5 M8.6 11.9v1.5 M3.6 8.4h1.5 M12.1 8.4h1.5 M5.1 4.9l1 1 M11.1 10.9l1 1 M12.1 4.9l-1 1 M6.1 10.9l-1 1"
            color={color}
          />
        </>
      ) : (
        <Line d="M11.6 11.2A4.4 4.4 0 0 1 6.9 5.3a4.6 4.6 0 1 0 4.7 5.9Z" color={color} />
      )}
      <Line
        d="M10.6 19.6h7.6a2.9 2.9 0 0 0 .3-5.8 4 4 0 0 0-7.7-.4 2.7 2.7 0 0 0-.2 6.2Z"
        color={color}
      />
    </Frame>
  );
}

function Rain({ color, size }: { color: string; size: number }) {
  return (
    <Frame size={size}>
      <Line
        d="M7 13.4h9.7a3.2 3.2 0 0 0 .3-6.4 4.5 4.5 0 0 0-8.6-.4A3 3 0 0 0 7 13.4Z"
        color={color}
      />
      <Line d="M8.6 16.6l-.9 2.6 M12 16.6l-.9 2.6 M15.4 16.6l-.9 2.6" color={color} />
    </Frame>
  );
}

function Snow({ color, size }: { color: string; size: number }) {
  return (
    <Frame size={size}>
      <Line
        d="M7 12.8h9.7a3.2 3.2 0 0 0 .3-6.4 4.5 4.5 0 0 0-8.6-.4A3 3 0 0 0 7 12.8Z"
        color={color}
      />
      <Line d="M8.6 16.2v2.4 M7.4 17.4h2.4 M15.4 16.2v2.4 M14.2 17.4h2.4" color={color} />
    </Frame>
  );
}

function Storm({ color, size }: { color: string; size: number }) {
  return (
    <Frame size={size}>
      <Line
        d="M7 12h9.8a3.1 3.1 0 0 0 .3-6.2 4.4 4.4 0 0 0-8.5-.4A2.9 2.9 0 0 0 7 12Z"
        color={color}
      />
      <Line d="M13.4 14.2l-1.8 3.3h2.6l-1.4 3" color={color} />
    </Frame>
  );
}

function Fog({ color, size }: { color: string; size: number }) {
  return (
    <Frame size={size}>
      <Line
        d="M7 11.8h9.6a3.1 3.1 0 0 0 .3-6.2 4.4 4.4 0 0 0-8.4-.4A2.9 2.9 0 0 0 7 11.8Z"
        color={color}
      />
      <Line d="M6.4 15.6h11.2 M8.2 18.8h7.6" color={color} />
    </Frame>
  );
}

/** Elige el glifo según el código WMO; un código desconocido cae en nube. */
export function WeatherIcon({ code, isDay, color, size = 28 }: WeatherIconProps) {
  if (code === 0)
    return isDay ? <Sun color={color} size={size} /> : <Moon color={color} size={size} />;
  if (code <= 2) return <Partly isDay={isDay} color={color} size={size} />;
  if (code === 3) return <Cloud color={color} size={size} />;
  if (code === 45 || code === 48) return <Fog color={color} size={size} />;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return <Rain color={color} size={size} />;
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return <Snow color={color} size={size} />;
  }
  if (code >= 95) return <Storm color={color} size={size} />;
  return <Cloud color={color} size={size} />;
}
