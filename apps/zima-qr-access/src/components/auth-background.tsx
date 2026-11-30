import { StyleSheet, View } from 'react-native';
import {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Svg,
} from 'react-native-svg';

import { colors } from '@/theme';

/**
 * Fondo del login: una versión móvil de los contornos del sidebar.
 * Es SVG nativo, no una imagen raster, para que escale sin peso extra.
 */
export function AuthBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          <LinearGradient id="auth-base" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#030820" />
            <Stop offset="0.5" stopColor="#071743" />
            <Stop offset="1" stopColor="#0B1D5C" />
          </LinearGradient>
          <RadialGradient id="auth-glow" cx="0.16" cy="0.2" r="0.8">
            <Stop offset="0" stopColor={colors.authWave} stopOpacity="0.5" />
            <Stop offset="0.55" stopColor="#172C8F" stopOpacity="0.2" />
            <Stop offset="1" stopColor="#030820" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="auth-wave" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor="#141F6B" stopOpacity="0.1" />
            <Stop offset="0.45" stopColor={colors.authWave} stopOpacity="0.5" />
            <Stop offset="1" stopColor={colors.authLine} stopOpacity="0.2" />
          </LinearGradient>
        </Defs>

        <Rect width="400" height="800" fill="url(#auth-base)" />
        <Circle cx="70" cy="150" r="300" fill="url(#auth-glow)" />

        <G fill="none" strokeLinecap="round">
          <Path
            d="M-120 700C30 560 100 810 280 620S450 500 540 600"
            stroke="url(#auth-wave)"
            strokeWidth="80"
            opacity={0.48}
          />
          <Path
            d="M-100 420C50 300 110 520 300 350S470 190 540 290"
            stroke="url(#auth-wave)"
            strokeWidth="46"
            opacity={0.3}
          />
        </G>

        <G stroke={colors.authLine} strokeOpacity="0.12" strokeWidth="0.8" fill="none">
          <Path d="M-40 540C70 470 140 620 280 500S420 420 460 500" />
          <Path d="M-40 566C70 496 140 646 280 526S420 446 460 526" />
          <Path d="M-40 592C70 522 140 672 280 552S420 472 460 552" />
          <Path d="M-40 618C70 548 140 698 280 578S420 498 460 578" />
          <Path d="M-40 644C70 574 140 724 280 604S420 524 460 604" />
        </G>
      </Svg>
    </View>
  );
}
