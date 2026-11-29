# Design: contexto del autorizador y notas en la bitácora

## Contexto del autorizador

**Decisión: snapshot al escribir, con respaldo de lectura.**

Se agregan tres columnas a `bitacora_entries`:

```
authorized_by_unit_path  varchar(500) null
authorized_by_document   varchar(50)  null
authorized_by_phone      varchar(30)  null
```

- Al escribir una entrada de pase (`pass_entry`, `pass_exit`, `pass_rejected`,
  `scan_denied` con pase), se resuelve la **membresía activa con unidad** de
  `authorized_by_person_id` en la comunidad de la entrada y se guarda su path.
  Documento y teléfono salen de `people`.
- Si la persona tiene varias membresías con unidad, se toma la más reciente por
  `created_at` (regla determinista y documentada).
- Las entradas anteriores a la migración no tienen snapshot: la API resuelve
  documento, teléfono y unidad **en lectura** para que la vista no quede vacía. El
  snapshot manda cuando existe, para que mover a una persona de unidad no reescriba
  el pasado.
- El snapshot no se anonimiza con la retención de datos: es parte del registro
  operativo de quién dejó entrar, igual que `authorized_by_name`.

## Contadores por fila

La lista devuelve, por entrada:

| Campo | Origen | Regla |
|---|---|---|
| `commentCount` | `bitacora_comments` | ya existe; se conserva |
| `newsCount` | `details.note` al crear | 1 si el guardia escribió una novedad, 0 si no |
| `photoCount` | `scan_photos` por `passScanId` | conteo por escaneo |

Los tres se calculan en la misma consulta de la página (subconsultas o un `group by`
por `pass_scan_id`) para no hacer N+1. Se devuelven también en el detalle.

**Comentario y novedad no son lo mismo:**

- **Novedad**: texto que el guardia escribe **al crear** el registro (la nota de la
  decisión de escaneo, o una entrada manual «Agregar novedad»). Vive en el
  `details.note` del registro y cuenta en `newsCount` de esa fila.
- **Comentario**: texto que se **agrega después** a un registro ya creado. Vive en
  `bitacora_comments` y cuenta en `commentCount`. Nunca incrementa `newsCount`.
- Una entrada manual es en sí una novedad: aparece como fila propia con
  `newsCount = 1` y sus comentarios posteriores van a `commentCount`.

## Columna Observación

La acción sale de `details.action` (`entry`/`exit`) y del tipo/resultado:

| Acción | Badge | Color |
|---|---|---|
| Ingresó | `success` | verde |
| Salió | `info` | azul |
| Rechazado | `destructive` | rojo |

El texto del resumen actual se mantiene al lado del badge. Para «Salió» se agrega
el variant `info` al Badge del dashboard (azul), que hoy no existe; el azul debe
coincidir con el que usa la app para la acción de salida.

## Columna Notas

Reemplaza «Comentarios». Tres contadores en línea, siempre visibles:

| Icono | Contador | Tooltip singular / plural |
|---|---|---|
| Post-it | `commentCount` | «1 comentario» / «2 comentarios» |
| Periódico | `newsCount` | «1 novedad» / «2 novedades» |
| Cámara | `photoCount` | «1 foto» / «2 fotos» |

Con cero se muestra `0` y el tooltip correspondiente («0 comentarios»). Los iconos
no son clicables en la fila; el detalle sigue mostrando la novedad, los comentarios
y la evidencia.

## Bordes

- Entrada sin pase (manual, turno): autorizador nulo y contadores de nota/foto en 0.
- `scan_denied` sin pase: sin contexto de autorizador.
- Entrada con pase pero autorizador sin membresía con unidad: se muestra el nombre
  y «—» en unidad.
- La retención anonimiza documento y nombre del visitante, no el contexto del
  autorizador.
- El contador de fotos cuenta las fotos del escaneo, no las que se hayan borrado
  por retención.
