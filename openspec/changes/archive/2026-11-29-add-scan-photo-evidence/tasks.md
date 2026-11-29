# Tasks: registro fotográfico de ingresos

## 1. Datos

- [x] 1.1 Migración `0044_scan_photos`: tabla, enum, índices y `communities.evidence_mode`.
- [x] 1.2 Esquema Drizzle `scan_photos` y campo `evidenceMode`.

## 2. API

- [x] 2.1 Servicio de fotos: subida, listado, lectura y purga.
- [x] 2.2 Rutas `POST /api/access/scans/:id/photos`, `GET /api/access/scans/:id/photos` y `GET /api/scan-photos/:id/content`.
- [x] 2.3 Configuración `PHOTO_MAX_BYTES`, `PHOTO_RETENTION_DAYS`, `PHOTO_RETENTION_ENABLED`.
- [x] 2.4 Purga diaria en el worker de retención.
- [x] 2.5 Validación de tipo real, tamaño, escaneo y `evidenceMode`.

## 3. App de guardia

- [x] 3.1 Captura con `CameraView` en la pantalla de decisión.
- [x] 3.2 Subida multipart al confirmar, sin bloquear.
- [x] 3.3 Reintento único y marca de "sin foto".

## 4. Dashboard

- [x] 4.1 Miniaturas en el detalle de la bitácora.
- [x] 4.2 Visor modal.

## 5. Pruebas

- [x] 5.1 Unitarias de validación y corte de retención.
- [x] 5.2 Integración: subida, autorización, reemplazo, entrega y purga.
- [x] 5.3 Manual en dispositivo.
