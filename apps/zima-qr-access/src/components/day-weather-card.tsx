import type { CurrentWeatherDto } from '@porteria/shared';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { WeatherIcon } from '@/components/weather-icons';
import { formatDayLabel, formatTime } from '@/lib/format';
import { colors, spacing, typography } from '@/theme';

export interface DayWeatherCardProps {
  /** Hora del dispositivo, ya alineada al minuto por `useClock`. */
  now: Date;
  /** Clima de la comunidad; `null` deja la tarjeta en día y hora. */
  weather: CurrentWeatherDto | null;
}

/**
 * Día, hora y clima del Inicio.
 *
 * Es el primer dato que el guardia necesita al abrir la app: la fecha completa
 * y la hora en grande, con el clima al costado cuando la API lo entrega. Sin
 * clima no hay hueco ni mensaje: la tarjeta queda sólo con el reloj.
 */
export function DayWeatherCard({ now, weather }: DayWeatherCardProps) {
  const current = weather?.available ? weather : null;
  const dayLabel = formatDayLabel(now);
  const timeLabel = formatTime(now);
  const temperature = current ? `${Math.round(current.temperatureC)} °C` : null;

  // Un solo nodo para lectores de pantalla: la tarjeta se lee de corrido.
  const spoken = current
    ? `${dayLabel}, ${timeLabel}, ${temperature}, ${current.condition}${
        current.location ? `, ${current.location}` : ''
      }`
    : `${dayLabel}, ${timeLabel}`;

  return (
    <Card>
      <View style={styles.row} accessible accessibilityLabel={spoken}>
        <View style={styles.clock}>
          <Text style={styles.day}>{dayLabel.toUpperCase()}</Text>
          <Text style={styles.time}>{timeLabel}</Text>
        </View>

        {current ? (
          <View style={styles.weather}>
            <View style={styles.temperatureRow}>
              <WeatherIcon
                code={current.code}
                isDay={current.isDay}
                color={colors.primary}
                size={30}
              />
              <Text style={styles.temperature}>{temperature}</Text>
            </View>
            <Text style={styles.condition} numberOfLines={2}>
              {current.condition}
            </Text>
            {current.location ? (
              <Text style={styles.location} numberOfLines={1}>
                {current.location}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  clock: {
    gap: 2,
  },
  day: {
    color: colors.textMuted,
    fontSize: typography.tiny,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  time: {
    color: colors.text,
    fontSize: 36,
    fontWeight: '700',
    // Las cifras no cambian de ancho entre minutos: la hora no "baila".
    fontVariant: ['tabular-nums'],
  },
  weather: {
    alignItems: 'flex-end',
    gap: 2,
    flexShrink: 1,
  },
  temperatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  temperature: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  condition: {
    color: colors.textMuted,
    fontSize: typography.tiny,
    textAlign: 'right',
  },
  // Ciudad de la comunidad tal como la reporta el mapa; un tono más tenue
  // que la condición para no competir con la temperatura.
  location: {
    color: colors.textMuted,
    fontSize: typography.tiny,
    textAlign: 'right',
    opacity: 0.85,
  },
});
