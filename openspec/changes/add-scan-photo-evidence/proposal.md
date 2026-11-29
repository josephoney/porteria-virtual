# Proposal: registro fotográfico de ingresos

## Why

La bitácora dice quién entró y a qué unidad, pero no deja constancia visual. Para
una reclamación o una investigación posterior ("¿entró esa persona?", "¿qué
vehículo era?") la administración no tiene evidencia.

## What Changes

- Cada ingreso autorizado puede llevar una foto de la **persona** y una del
  **vehículo** cuando el pase lo declara.
- Las fotos se guardan aparte del registro y se sirven solo por un endpoint
  autenticado; nunca hay URL pública.
- Retención de **30 días** con purga diaria y, en S3, lifecycle como respaldo.
- La captura es **opcional y no bloquea el acceso**: sin cámara, sin permiso o
  sin red, el ingreso se registra igual.

## Impact

- **Datos**: tabla `scan_photos` y `communities.evidence_mode`.
- **API**: subida multipart por escaneo, metadatos y entrega autenticada.
- **App de guardia**: captura en la pantalla de decisión y subida en segundo plano.
- **Dashboard**: miniaturas en el detalle de la bitácora.
- **Retención**: job diario que borra objetos y filas.
- **Almacenamiento**: el volumen local actual sirve para el piloto; S3 para
  varias comunidades.

## Non-goals

Reconocimiento facial, biometría, video continuo, fotos de salida, miniaturas
persistidas.
