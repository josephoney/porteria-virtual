# Tasks: contexto del autorizador y notas en la bitácora

## 1. Datos

- [ ] 1.1 Migración: `authorized_by_unit_path`, `authorized_by_document` y `authorized_by_phone` en `bitacora_entries`.
- [ ] 1.2 Esquema Drizzle y tipos compartidos del DTO.

## 2. API

- [ ] 2.1 Resolver la membresía con unidad del autorizador al escribir y guardar el snapshot.
- [ ] 2.2 Respaldo de lectura para entradas sin snapshot.
- [ ] 2.3 Contadores `commentCount`, `newsCount` y `photoCount` en lista y detalle, sin N+1.
- [ ] 2.4 Exponer los campos nuevos en el DTO y en la respuesta del detalle.

## 3. Dashboard

- [ ] 3.1 Columna «Autorizó» con `Nombre · Unidad`.
- [ ] 3.2 Detalle con unidad, documento y teléfono.
- [ ] 3.3 Variant `info` (azul) en el Badge.
- [ ] 3.4 Badge de acción en «Observación»: Ingresó, Salió, Rechazado.
- [ ] 3.5 Columna «Notas» con tres contadores, iconos y tooltips, incluidos los ceros.

## 4. Pruebas

- [ ] 4.1 Integración: snapshot del autorizador con varias membresías.
- [ ] 4.2 Integración: comentario posterior no suma novedad; novedad de creación y entrada manual sí.
- [ ] 4.3 E2E de la vista: badges y tooltips.
