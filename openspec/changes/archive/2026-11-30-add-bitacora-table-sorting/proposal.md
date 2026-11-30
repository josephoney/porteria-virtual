# Proposal: ordenar y agrupar la bitácora

## Why

La bitácora solo se puede leer en el orden en que ocurrieron los movimientos. Para
auditar no se puede ordenar por persona, guardia, autorizador, destino, acceso o
comunidad, y la entrada y la salida de un mismo pase quedan separadas por otros
movimientos, así que emparejarlas exige buscarlas a mano.

## What Changes

- **Ordenar por columna**: al hacer clic en Fecha, Persona, Guardia, Autorizó,
  Destino, Acceso o Comunidad, la tabla se ordena por esa columna y el segundo
  clic invierte el sentido. La fecha empieza por lo más reciente; los textos por
  A→Z.
- **Indicador de orden** en el encabezado activo (flecha y sentido).
- **Casilla «Agrupar usos»**: apagada, los movimientos van en orden cronológico;
  encendida, la salida y la entrada del mismo pase quedan juntas.
  - Con fecha descendente (reciente primero): salida y en seguida entrada.
  - Con fecha ascendente: entrada y en seguida salida.
- El orden y la agrupación se conservan al filtrar y al cambiar de página.

## Impact

- `GET /api/bitacora`: parámetros `sort`, `dir` y `group`.
- Dashboard: encabezados clicables, indicador y casilla «Agrupar usos».
- Sin cambios de datos.
