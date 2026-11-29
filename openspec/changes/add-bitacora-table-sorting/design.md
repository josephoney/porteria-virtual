# Design: ordenar y agrupar la bitácora

## API

`GET /api/bitacora` acepta:

| Parámetro | Valores | Default |
|---|---|---|
| `sort` | `date`, `person`, `guard`, `authorizer`, `destination`, `accessPoint`, `community` | `date` |
| `dir` | `asc`, `desc` | `desc` |
| `group` | `none`, `pass` | `none` |

El orden se resuelve en SQL, no en el cliente: si se ordenara solo la página
visible, la paginación mentiría.

## Expresiones de orden

| `sort` | Expresión |
|---|---|
| `date` | `created_at` |
| `person` | `lower(details->'visitor'->>'firstName' \|\| ' ' \|\| details->'visitor'->>'lastName')` |
| `guard` | `lower(people.firstName \|\| ' ' \|\| people.lastName \|\| accounts.email)` |
| `authorizer` | `lower(authorized_by_name)` |
| `destination` | `lower(destination_path)` |
| `accessPoint` | `lower(access_point_name)` |
| `community` | `lower(communities.name)` |

Los nulos van al final en ambos sentidos. `dir` se aplica sobre la expresión; en
`person`, la coma ordena por apellido y luego nombre.

## Agrupación por uso

`group=pass` junta la entrada y la salida del mismo `pass_id`.

- Clave de grupo: `pass_id` cuando existe; para las filas sin pase (manual, turno)
  la clave es su propio `id`, así quedan como filas sueltas.
- Posición del grupo: por la fecha más reciente del grupo en `desc` y por la más
  antigua en `asc` (ventana `max`/`min` sobre `pass_id`).
- Dentro del grupo: `created_at` en el mismo sentido.
  - `desc` (reciente primero) → salida y en seguida entrada.
  - `asc` → entrada y en seguida salida.
- La paginación sigue siendo por filas: un grupo puede partirse en el borde de
  página; como máximo se separa un par.

**Decisión:** «Agrupar usos» ordena por fecha. Si había una columna activa, al
activar la casilla se vuelve a Fecha (manteniendo el sentido) para que el par
tenga una posición clara.

## Dashboard

- Cada encabezado ordenable es un botón con `aria-sort` y flecha.
  - Primer clic en Fecha: `desc` (reciente primero). Siguiente clic: `asc`.
  - Primer clic en columnas de texto: `asc` (A→Z). Siguiente clic: `desc`.
  - Clic en otra columna empieza por su sentido por defecto.
- La casilla «Agrupar usos» vive junto a los filtros. Al activarla se ordena por
  fecha y se muestra una nota corta si había otra columna activa.
- Filtros, página, orden y agrupación viven en el estado de la vista; cambiar de
  página o filtrar conserva el orden.
