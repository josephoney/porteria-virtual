# Proposal: Día, hora y clima en Inicio

## Why

El guardia vive de la hora. Su jornada se arma con turnos, la bitácora se ordena por hora y cada
decisión de la puerta lleva fecha. Hoy la app no la muestra en ninguna parte del Inicio: para saber
"qué día es" o "qué hora es" hay que salir de la app, y cuando el teléfono está en la mesa o en el
bolsillo la pantalla de Inicio no responde ninguna de las dos preguntas. El residente tiene el mismo
hueco cuando abre la app para revisar sus pases.

El clima no es un adorno: en la puerta explica la fila de visitantes, la ropa del turno y hasta el
estado de un vehículo que se fotografía como evidencia. Va en el mismo bloque porque comparte el
contexto —dónde y cuándo— y porque así se lee de un vistazo, sin otra tarjeta.

No hay widget que importar: las librerías de UI no conocen nuestros tokens ni el tema oscuro, y las
de clima traen su propio diseño. Se construye una tarjeta propia, con un solo dato externo: el clima.

## What Changes

- **Tarjeta de día y hora** en el Inicio del guardia, justo debajo de "¡Bienvenido, …!", y en el del
  residente como primer bloque del cuerpo (el encabezado ya saluda).
- **Día, fecha y hora en un solo bloque**: día de la semana y fecha en una línea ("miércoles 10 de
  diciembre") y la hora en grande ("14:32"), con la hora local del teléfono. Se actualiza sola cada
  minuto, sin recargar datos, y el reloj funciona sin red.
- **Clima actual** en la misma tarjeta: temperatura y condición con ícono ("21 °C · Parcialmente
  nublado"). Es best-effort: si la comunidad no tiene coordenadas, si la fuente no responde o no hay
  red, la tarjeta muestra sólo día y hora, sin errores ni avisos.
- **Endpoint `GET /api/weather/current`** en la API: resuelve la comunidad de la sesión, consulta una
  fuente gratuita sin llave (Open-Meteo) con sus coordenadas, traduce el código a una condición en
  español y cachea por comunidad. Las coordenadas nunca salen al cliente.
- **Nada de permisos nuevos**: no se pide ubicación del dispositivo; la posición es la de la
  comunidad, que el administrador ya configura en el panel.

## Non-goals

- No se agrega pronóstico por horas ni por días: sólo el estado actual.
- No se geocodifica la dirección de la comunidad: sin coordenadas no hay clima. Tampoco se agregan
  campos nuevos a la base, `communities.latitude` y `longitude` ya existen.
- No se cambia el reloj del sistema ni se usa la zona horaria de la comunidad para la hora de la
  tarjeta: el teléfono está en la puerta y su hora local es la que el guardia necesita.
- No entra el clima al kiosco ni a la web pública.

## Capabilities

### New Capabilities

- `zima-home-widget`: tarjeta de día, hora y clima en el Inicio de la app, y el endpoint que la
  alimenta.

### Modified Capabilities

Ninguna.

## Impact

- `apps/zima-qr-access/src/screens/guard-home.tsx`
- `apps/zima-qr-access/src/screens/resident-home.tsx`
- `apps/zima-qr-access/src/components/day-weather-card.tsx` (nuevo)
- `apps/zima-qr-access/src/components/weather-icons.tsx` (nuevo)
- `apps/zima-qr-access/src/hooks/use-clock.ts` (nuevo)
- `apps/zima-qr-access/src/hooks/use-weather.ts` (nuevo)
- `apps/zima-qr-access/src/api/weather.ts` (nuevo)
- `packages/shared/src/dto/weather.ts` (nuevo)
- `server/api/src/services/weather.service.ts` (nuevo)
- `server/api/src/routes/weather.routes.ts` (nuevo)
- `server/api/src/config.ts` (`WEATHER_*`)
- `server/api/test/weather.service.test.ts` (nuevo)
- `apps/dashboard/src/components/admin/AdminPanel.tsx` (ayuda en coordenadas de la comunidad)
- `docs/design-system.md`, `docs/arquitectura-plataforma.md`, `docs/api-v1-contract.md`
