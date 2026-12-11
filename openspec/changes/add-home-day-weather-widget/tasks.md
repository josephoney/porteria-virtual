# Tasks: Día, hora y clima en Inicio

## 1. Servidor

- [x] 1.1 `WEATHER_ENABLED`, `WEATHER_BASE_URL`, `WEATHER_TIMEOUT_MS` y `WEATHER_CACHE_TTL_MS` en
      `server/api/src/config.ts` y en `.env.example`.
- [x] 1.2 `currentWeather(communityId)` en `server/api/src/services/weather.service.ts`: lee
      `communities.latitude/longitude`, corta si faltan o si la integración está apagada, llama a
      Open-Meteo con `AbortSignal.timeout`, traduce el código WMO a condición en español y cachea por
      comunidad con la vigencia configurada (un fallo no se cachea). El pedido y el cache viven en
      `fetchWeather`/`weatherForCommunity`, separados de la lectura de coordenadas para poder probarlos
      con `fetch` stubeado.
- [x] 1.3 `GET /api/weather/current` en `server/api/src/routes/weather.routes.ts`, registrada como el
      resto de rutas comunitarias: sesión con membresía activa, `200 { available: true, ... }` o
      `200 { available: false }`, nunca coordenadas.
- [x] 1.4 DTO `WeatherNowDto` en `packages/shared/src/dto/weather.ts` y su export en el índice del
      paquete.
- [x] 1.5 Prueba `server/api/test/weather.service.test.ts` con `fetch` stubeado: código conocido,
      código desconocido, fuente con error, sin red, integración apagada, cache (una sola llamada en
      dos consultas), cache vencida y fallo no cacheado. El caso "sin coordenadas" se verifica contra
      la base en 5.2.

## 2. App del guardia y del residente

- [x] 2.1 `src/api/weather.ts` con `getCurrentWeather()` sobre el cliente tipado de la app.
- [x] 2.2 `src/hooks/use-clock.ts`: `Date` que avanza alineado al minuto y se refresca al volver a la
      pantalla.
- [x] 2.3 `src/hooks/use-weather.ts`: pide el clima al entrar, refresca cada diez minutos sólo con la
      pestaña a la vista y conserva el último valor bueno si falla (sin pintar errores).
- [x] 2.4 `src/components/weather-icons.tsx`: glifos de sol, sol con nube, nube, lluvia, tormenta y
      niebla/nieve con el trazo de los íconos existentes y variante de noche.
- [x] 2.5 `src/components/day-weather-card.tsx`: día y fecha en una línea, hora en grande con
      `tabular-nums`, clima a la derecha cuando existe; sin clima la tarjeta queda en día y hora; un
      solo nodo de accesibilidad con la frase completa.
- [x] 2.6 `src/screens/guard-home.tsx`: la tarjeta entra entre "¡Bienvenido, …!" y el estado del
      turno.
- [x] 2.7 `src/screens/resident-home.tsx`: la tarjeta es el primer bloque del cuerpo.
- [x] 2.8 La tarjeta muestra la ciudad/zona del perfil de la comunidad (`location` del DTO)
      junto a la condición, y la incluye en la frase accesible.

## 3. Dashboard

- [x] 3.1 Ayuda en latitud y longitud del formulario de comunidad (`AdminPanel.tsx`) explicando que
      habilitan el clima del Inicio; el guardado no las exige.
- [x] 3.2 `weather.service.ts` arma `location` con municipio y departamento de la comunidad
      (o el país), sin consultar a la fuente ni exponer coordenadas.

## 4. Documentación

- [x] 4.1 `docs/design-system.md`: nota de la app móvil con el tema propio y la tarjeta como patrón
      (tipografía, medidas, degradación sin clima).
- [x] 4.2 `docs/arquitectura-plataforma.md`: la llamada saliente a la fuente de clima, el cache por
      comunidad y las variables de entorno.

## 5. Verificación

- [x] 5.1 Gates: `tsc` de shared y API, `tsc --noEmit` de la app, `tsc -b` del dashboard, eslint,
      prettier y `openspec validate add-home-day-weather-widget --strict`.
- [x] 5.2 Prueba del servicio en verde y una consulta real a `GET /api/weather/current` con sesión de
      guardia y otra con comunidad sin coordenadas. Verificado: 9/9 pruebas y consulta real a
      Open-Meteo con coordenadas temporales en una comunidad de prueba (`15.3 °C · Chubascos`,
      segunda consulta servida por el cache, coordenadas restauradas); una comunidad sin coordenadas
      responde `{ "available": false }`.
- [ ] 5.3 En el dispositivo: la hora avanza sola, la tarjeta se ve bien en el tema oscuro y el clima
      desaparece sin errores al cortar la red o vaciar las coordenadas.
