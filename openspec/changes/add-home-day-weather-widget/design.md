# Design: Día, hora y clima en Inicio

## 1. Construir la tarjeta, no importar un widget

No se instala ninguna dependencia de UI. La tarjeta se arma con lo que ya existe: `Card`, los tokens
de `src/theme.ts` (`colors`, `radius`, `spacing`, `typography`) y `react-native-svg` para los íconos,
igual que las baldosas de evidencia y los íconos de acción del escaneo.

Motivos:

- **Tema propio.** Las librerías de widgets traen sus colores, radios y sombras; el tema oscuro de la
  app quedaría con una isla ajena. Nuestros tokens ya resuelven eso.
- **Sin dependencias nuevas.** La app no suma paquetes por un reloj: `Intl` y `Date` están en Hermes
  y en `react-native-web`, y el clima llega por HTTP.
- **Mismo código en teléfono y PWA.** Un widget con `Reanimated` o `BlurView` se comporta distinto en
  el navegador; una tarjeta de `View`/`Text`/`Svg` funciona igual en los dos.
- **Sin permisos extra.** Un widget de clima de terceros suele pedir ubicación del dispositivo. Acá la
  posición es la de la comunidad y se resuelve en el servidor.

## 2. La hora la pone el teléfono, no el servidor

La tarjeta usa la hora local del dispositivo (`new Date()` + `Intl.DateTimeFormat('es-CO')`). El
guardia mira su teléfono parado en la puerta: su reloj es el que necesita, y además funciona sin red.
No se usa `communities.timezone` acá; esa zona horaria gobierna horarios de pases y conteo de usos en
el servidor y su uso en la app queda para cuando el Inicio muestre datos de otras comunidades.

El reloj se actualiza con un `useClock` propio: un intervalo alineado al cambio de minuto (se
recalcula `60000 - ahora % 60000` en cada tick, así no se atrasa) y un `AppState`/focus que fuerza un
tick al volver a la pantalla. Se escribe `HH:MM`; los segundos no aportan y hacen parpadear el bloque.

## 3. El clima: fuente gratuita detrás de la API

**Fuente:** Open-Meteo (`https://api.open-meteo.com/v1/forecast`), sin llave ni registro,
`current=temperature_2m,weather_code,is_day&timezone=auto`. Se eligió por no exigir credenciales (no
hay secreto que rotar ni cuota por llave) y por devolver códigos WMO estables. Alternativas
descartadas: OpenWeatherMap y WeatherAPI (llave + límite por plan), y servicios que exigen SDK de
cliente.

**Por qué detrás de la API y no desde la app:**

- Las coordenadas de la comunidad son un dato del servidor; no tienen por qué viajar al teléfono.
- Una consulta por comunidad cada pocos minutos en vez de una por dispositivo: el cache es del
  servidor y el guardia no gasta datos.
- El navegador (PWA) queda sin hosts externos en su `connect-src`, sin CORS y sin depender de la IP
  del usuario.
- Un solo lugar para timeout, cache y traducción de códigos.

**Endpoint:** `GET /api/weather/current`

- Sesión requerida, con membresía activa (comunidad de la sesión), igual que el resto de rutas
  comunitarias.
- 200 `{ available: true, temperatureC, condition, code, isDay, updatedAt }` o 200
  `{ available: false }`. No hay error cuando falta el dato: es información accesoria y la tarjeta
  sabe quedarse sin ella.
- Nunca devuelve coordenadas.

**Cache:** `Map<communityId, { payload, fetchedAt }>` en memoria del proceso, TTL de 10 minutos. Con
varias puertas de la misma comunidad se hace una sola llamada. Un fallo no se cachea: el siguiente
intento vuelve a consultar, para no arrastrar un hueco de 10 minutos.

**Timeout y fallos:** `AbortSignal.timeout(3000)`. Cualquier error (red, 5xx, JSON raro, código
desconocido) se registra con el logger del API sin datos personales y se responde
`{ available: false }`.

**Configuración** (`server/api/src/config.ts`):

| Variable               | Default                                  | Para qué                              |
| ---------------------- | ---------------------------------------- | ------------------------------------- |
| `WEATHER_ENABLED`      | `true`                                   | Apaga la integración sin tocar código |
| `WEATHER_BASE_URL`     | `https://api.open-meteo.com/v1/forecast` | Permite apuntar a un stub en pruebas  |
| `WEATHER_TIMEOUT_MS`   | `3000`                                   | Corte de la llamada saliente          |
| `WEATHER_CACHE_TTL_MS` | `600000`                                 | Vigencia del cache por comunidad      |

**Códigos WMO → condición (español corto):** 0 Despejado · 1–2 Parcialmente nublado · 3 Nublado ·
45,48 Niebla · 51–57 Llovizna · 61–67 Lluvia · 71–77 Nieve · 80–82 Chubascos · 85–86 Nevada ·
95–99 Tormenta. El ícono lo elige la app por familia (sol, sol con nube, nube, lluvia, tormenta,
niebla/nieve) y usa la forma de noche cuando `isDay` es falso.

## 4. La tarjeta

```
┌──────────────────────────────────────────────┐
│ MIÉRCOLES 10 DE DICIEMBRE                 ☀  │
│ 14:32                        21 °C · Despejado│
└──────────────────────────────────────────────┘
```

- `Card` con `flexDirection: 'row'`, dos columnas: izquierda día/fecha + hora grande (36–40,
  `fontVariant: ['tabular-nums']` para que no baile al cambiar el minuto); derecha ícono + temperatura
  (22) y condición (12–13, `colors.textMuted`).
- Sin borde propio ni fondo nuevo: la tarjeta usa los tokens actuales. El acento es la hora en
  `colors.text` y la condición en `colors.textMuted`; el ícono en `colors.primary` de día y
  `colors.textMuted` de noche.
- Sin clima, la columna derecha no se renderiza y la tarjeta queda sola con el día y la hora, sin
  huecos ni textos tipo "sin datos".
- La fila superior no repite el saludo: el `AppHeader` y el "¡Bienvenido, …!" ya están arriba.

**Ubicación:** en el Inicio del guardia, entre "¡Bienvenido, …!" y el estado del turno; en el del
residente, primer bloque del cuerpo, antes del aviso de unidad y del botón "Crear pase".

**Accesibilidad:** el bloque completo es un solo nodo con
`accessibilityLabel="miércoles 10 de diciembre, 14:32, 21 grados, despejado"` (sin clima, sin la parte
final). Nada de botones: la tarjeta no navega.

## 5. Piezas

| Pieza               | Archivo                                      | Responsabilidad                                                                          |
| ------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `DayWeatherCard`    | `src/components/day-weather-card.tsx`        | Pinta día, hora y clima; recibe todo por props                                           |
| `useClock`          | `src/hooks/use-clock.ts`                     | Devuelve `Date` alineado al minuto y al volver a foco                                    |
| `useWeather`        | `src/hooks/use-weather.ts`                   | Pide el clima, refresca cada 10 min con la pestaña en foco, guarda el último valor bueno |
| `getCurrentWeather` | `src/api/weather.ts`                         | `GET /api/weather/current` con el cliente tipado de la app                               |
| `currentWeather`    | `server/api/src/services/weather.service.ts` | Comunidad, cache, Open-Meteo, WMO → español                                              |
| `WeatherIcon`       | `src/components/weather-icons.tsx`           | Seis glifos `Svg` con el trazo de los íconos existentes                                  |

## 6. Riesgos y respuestas

- **Sin coordenadas nadie ve el clima.** El panel ya edita `latitude`/`longitude`; se agrega ayuda en
  ese formulario explicando que habilitan el clima del Inicio. No se bloquea el guardado.
- **El proceso se reinicia y el cache se pierde.** Es aceptable: son 10 minutos y una llamada barata.
- **Fuente caída.** La tarjeta se degrada a día y hora; no hay reintento agresivo ni spam de logs
  (un error por intento con el logger del API).
- **Zona horaria.** Si el teléfono está mal configurado, la hora mostrada será la del teléfono. Es la
  que el guardia usa para leer la bitácora, que también se muestra en hora local del dispositivo.
- **Noche/día.** `isDay` viene de la fuente y sólo cambia el ícono; no se calcula por coordenadas.
