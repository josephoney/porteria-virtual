# Proposal: Navegación por pestañas y usabilidad de Zima QR Access

## Why

La app hoy es una sola pila de tarjetas que crece hacia abajo: para llamar a un
ascensor, iniciar un turno o buscar el historial hay que desplazarse y adivinar dónde
está cada cosa. No hay menú, no hay secciones, y los datos de la persona y de la unidad
solo aparecen como texto suelto arriba. Cerrar sesión vive al final de esa lista.

El público principal son residentes mayores: necesitan ver siempre las mismas cuatro o
tres entradas, un encabezado que diga quiénes son y en qué unidad están, y formularios
que no muestren diez campos cuando solo se van a usar tres.

## What Changes

- **Barra inferior por rol.** Residente: Inicio, Mi unidad, Accesos. Guardia: Inicio,
  Turno, Accesos, Comunicación. Como máximo cuatro pestañas, siempre con ícono y texto.
- **Encabezado persistente** con saludo, comunidad y unidad, campana de notificaciones y
  un botón de cuenta (correo, cambiar de contexto, cerrar sesión).
- **Inicio del guardia** sin la caja "Mis turnos": estado del turno, punto de acceso,
  duración y la acción principal (iniciar turno o escanear).
- **Pestaña Turno** para iniciar, cambiar de punto y cerrar el turno, con el historial de
  turnos del guardia.
- **Pestaña Accesos** con el escáner y el registro del turno en curso.
- **Pestaña Comunicación** con un lugar estable para la futura comunicación con la
  central y el botón de pánico, deshabilitado y explicado mientras no exista el backend.
- **Pestaña Mi unidad** del residente: unidad, responsable, integrantes e invitación
  (el API llega con `add-delegated-subusers`).
- **Pestaña Accesos** del residente: pases activos e historial con filtros y la acción
  principal para crear un pase.
- **Formulario de pase progresivo**: visitante, vigencia y resumen siempre visibles; el
  resto (acompañantes, vehículo, horario, usos, PIN) dentro de "Opciones avanzadas".
- **Base de accesibilidad para personas mayores**: toques de 48 dp como mínimo, cuerpo de
  texto de 16 px o más, contraste AA, una sola acción principal por pantalla y
  confirmación en las acciones destructivas.
- **Non-goals:** no cambia el API, no agrega notificaciones (las cubre
  `add-zima-app-notifications`), no implementa la comunicación con la central, no rediseña
  el dashboard y no introduce modo claro.

## Capabilities

### New Capabilities

- `zima-app-shell`: navegación por pestañas, encabezado, inicio del residente, Mi unidad y
  Accesos del residente.

### Modified Capabilities

- `zima-guard-scan`: división en pestañas, se elimina el token manual y las secciones
  colapsables, y la verificación alternativa pasa a ser la cédula.
- `access-app-usability`: toques, legibilidad, divulgación progresiva, acción principal
  única y confirmación de acciones destructivas.
- `zima-pass-creation`: formulario progresivo con opciones avanzadas.

## Impact

- **App**: `app/(tabs)/*`, `app/_layout.tsx`, `app/create.tsx`, `app/pass/[id].tsx`,
  `src/components/app-header.tsx`, `src/screens/*`, `src/theme.ts` y
  `src/auth/roles.ts` (destino por rol).
- **Navegación**: `homeForRole` deja de devolver `/home` y `/scan`; se mantienen
  redirecciones desde esas rutas para no romper enlaces guardados.
- **Depende de**: `add-delegated-subusers` para la lista de integrantes; el resto de la
  pestaña Mi unidad funciona con la sesión actual.
- **Habilita**: `add-zima-app-notifications` coloca la campana y los deep links en este
  armazón.
- **Prioridad:** P1. Conviene hacerlo antes de las notificaciones para no construir
  funciones sobre pantallas que se van a dividir.
