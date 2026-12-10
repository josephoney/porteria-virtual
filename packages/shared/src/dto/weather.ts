/**
 * Clima del Inicio.
 *
 * La tarjeta de día y hora sólo pinta el clima cuando la API lo entrega: es un
 * dato accesorio, y `available: false` es una respuesta válida (sin
 * coordenadas en la comunidad, integración apagada o fuente caída).
 */
export interface WeatherNowDto {
  available: true;
  /** Grados Celsius con un decimal como máximo. */
  temperatureC: number;
  /** Condición corta en español: "Despejado", "Parcialmente nublado", … */
  condition: string;
  /** Código meteorológico WMO que mandó la fuente. */
  code: number;
  /** La fuente informa si en la comunidad es de día. */
  isDay: boolean;
  /** Momento en que la API resolvió el dato (ISO 8601). */
  updatedAt: string;
}

export interface WeatherUnavailableDto {
  available: false;
}

export type CurrentWeatherDto = WeatherNowDto | WeatherUnavailableDto;
