# Tasks: ordenar y agrupar la bitácora

## 1. API

- [x] 1.1 Aceptar `sort`, `dir` y `group` en el esquema de la consulta de bitácora.
- [x] 1.2 Implementar las expresiones de orden por columna con nulos al final.
- [x] 1.3 Implementar la agrupación por `pass_id` con ventana de fecha y orden interno.
- [x] 1.4 Pruebas de integración: cada columna, ambos sentidos, agrupación desc/asc y fila sin salida.
- [x] 1.5 Verificar que el total y la paginación no cambian con el orden.

## 2. Dashboard

- [x] 2.1 Encabezados ordenables con botón, flecha y `aria-sort`.
- [x] 2.2 Estado de orden con defaults (fecha descendente, texto ascendente) y alternancia.
- [x] 2.3 Casilla «Agrupar usos» junto a los filtros, con el cambio de orden a fecha.
- [x] 2.4 Enviar `sort`, `dir` y `group` en cada consulta y conservarlos al filtrar o paginar.
- [x] 2.5 Aviso corto cuando agrupar cambia la columna activa.`n- [x] 2.6 Enmarcar cada par entrada/salida contiguo con borde grueso y oscuro, sin enmarcar filas sueltas.

## 3. Pruebas

- [ ] 3.1 Verificar el orden por fecha y por cada columna de texto.
- [ ] 3.2 Verificar agrupación con pares completos, sin salida y en el borde de página.
- [x] 3.3 `tsc`, `eslint` y `openspec validate --strict`.
