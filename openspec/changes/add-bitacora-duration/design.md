# Design: duración del uso

## Cálculo

- Solo aplica a `pass_entry` y `pass_exit` con `pass_id`.
- **Salida**: se busca la entrada más reciente del mismo pase anterior a la salida;
  `duración = salida.created_at − entrada.created_at`.
- **Entrada**: se busca la salida más próxima del mismo pase posterior a la
  entrada; si existe, se calcula; si no, `null` (el uso sigue abierto).
- La consulta usa los `created_at` de la bitácora, que es el registro que se está
  auditando; no depende de `pass_scans`.

## Presentación

`passDurationSeconds` viaja en el detalle y el dashboard lo formatea:

| Segundos | Texto |
|---|---|
| 45 | `45 s` |
| 900 | `15 min` |
| 3900 | `1 h 05 min` |

Sin pareja (entrada sin salida, movimiento manual, rechazo sin pase): `—`.

## Bordes

- Varias entradas y salidas del mismo pase: se usa la más cercana en el tiempo, que
  corresponde al uso en curso.
- Una denegación no consume uso y no aporta duración.
- La retención no toca estos campos: son horas, no datos personales.
