## ADDED Requirements

### Requirement: Home day card

The Inicio screen of the guard and of the resident SHALL show the weekday, the date and the time in
one card placed at the top of the body, right below the welcome.

#### Scenario: Inicio del guardia

- **WHEN** el guardia abre Inicio
- **THEN** debajo de "¡Bienvenido, …!" aparece una tarjeta con el día y la fecha en una línea
  ("miércoles 10 de diciembre") y la hora en grande ("14:32")
- **THEN** la tarjeta va antes del estado del turno y no repite el saludo

#### Scenario: Inicio del residente

- **WHEN** el residente abre Inicio
- **THEN** la tarjeta es el primer bloque del cuerpo, debajo del encabezado que ya saluda
- **THEN** no se agrega un saludo nuevo en el cuerpo

#### Scenario: La hora avanza sola

- **WHEN** cambia el minuto con la pantalla abierta
- **THEN** la hora de la tarjeta cambia sin navegar, sin recargar datos y sin volver a pedir el clima

#### Scenario: Sin red

- **WHEN** el teléfono no tiene red
- **THEN** el día, la fecha y la hora siguen correctos porque salen del reloj del dispositivo

#### Scenario: Lectura accesible

- **WHEN** un lector de pantalla recorre la tarjeta
- **THEN** la lee como una sola frase con día, fecha, hora y, si hay, temperatura y condición
- **THEN** la tarjeta no se anuncia como botón ni abre nada al tocarla

### Requirement: Current weather

The card SHALL show the current temperature and condition of the community when they are available,
and SHALL hide that block without any notice when they are not.

#### Scenario: Clima disponible

- **WHEN** la comunidad tiene coordenadas y el servidor devuelve el clima
- **THEN** la tarjeta muestra "21 °C" con la condición en español ("Despejado", "Parcialmente
  nublado", "Lluvia", …) y un ícono acorde
- **THEN** el ícono distingue día de noche cuando la fuente lo informa

#### Scenario: Ciudad de la comunidad

- **WHEN** el perfil de la comunidad tiene municipio o departamento registrados
- **THEN** la tarjeta muestra esa ciudad o zona junto al clima ("Bogotá, Cundinamarca"),
  tomada del mapa al editar la comunidad y no de la fuente del clima
- **THEN** sin municipio ni departamento, pero con país, muestra el país; sin ninguno de
  los tres, no agrega la línea
- **THEN** la ciudad entra en la frase que lee el lector de pantalla

#### Scenario: Sin coordenadas o integración apagada

- **WHEN** la comunidad no tiene coordenadas o la integración está desactivada
- **THEN** la tarjeta muestra sólo día, fecha y hora
- **THEN** no aparece un texto de "sin datos", un error ni un botón de reintento

#### Scenario: El clima falla o no hay red

- **WHEN** la consulta falla, expira o el teléfono está sin red
- **THEN** la tarjeta conserva el último clima conocido de la sesión
- **THEN** en un arranque sin red muestra sólo día, fecha y hora
- **THEN** no se muestra ningún error en la pantalla

#### Scenario: Refresco acotado

- **WHEN** la persona permanece en Inicio
- **THEN** el clima se refresca cada diez minutos como máximo
- **THEN** no se consulta mientras la pestaña no está a la vista

#### Scenario: Sin permiso de ubicación

- **WHEN** la tarjeta se muestra por primera vez
- **THEN** la app no pide permiso de ubicación del dispositivo
- **THEN** la posición usada es la de la comunidad

### Requirement: Weather endpoint

The API SHALL serve the current weather of the caller's community from a keyless source, with cache
and timeout, and SHALL never expose the community coordinates.

#### Scenario: Respuesta con clima

- **WHEN** un usuario con membresía activa consulta `GET /api/weather/current`
- **THEN** la respuesta es `200` con `available: true`, temperatura, condición, código, indicador de
  día, ciudad/zona de la comunidad y la marca de actualización
- **THEN** la ciudad/zona sale del perfil de la comunidad, no de la fuente del clima
- **THEN** la respuesta no incluye latitud ni longitud

#### Scenario: Comunidad sin coordenadas

- **WHEN** la comunidad de la sesión no tiene latitud y longitud
- **THEN** la respuesta es `200` con `available: false`
- **THEN** no se llama a la fuente externa

#### Scenario: Cache por comunidad

- **WHEN** dos guardias de la misma comunidad consultan dentro de la vigencia del cache
- **THEN** la API responde con el valor guardado y llama a la fuente una sola vez

#### Scenario: Fuente lenta o caída

- **WHEN** la fuente externa tarda más que el tiempo límite o responde con error
- **THEN** la respuesta es `200` con `available: false`
- **THEN** el fallo queda registrado en el log del API sin datos personales
- **THEN** el fallo no se guarda en cache para no arrastrarlo

#### Scenario: Integración desactivada

- **WHEN** la variable de entorno de clima está apagada
- **THEN** la respuesta es `200` con `available: false`
- **THEN** la API no hace la llamada externa

#### Scenario: Condición en español

- **WHEN** la fuente devuelve un código meteorológico
- **THEN** la condición llega como una etiqueta corta en español
- **THEN** un código desconocido cae en una etiqueta genérica sin romper la respuesta
