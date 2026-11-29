# Design: registro fotográfico de ingresos

## Modelo

```
pass_scans (existente: persona, documento, placa, unidad, guardia, hora)
  └─ scan_photos (nueva)
       kind 'person' | 'vehicle'
       storageKey, mimeType, sizeBytes, checksum
```

- La foto se liga al **escaneo**, no al pase: el mismo pase puede tener varias
  entradas y cada una su evidencia.
- `communities.evidence_mode`: `off | suggested | required` (default
  `suggested`). En `off` la API rechaza subidas; en `required` el cliente muestra
  la captura como paso recomendado, pero la confirmación nunca se bloquea.
- La bitácora ya conoce `passScanId`, así que el dashboard pide las fotos de ese
  escaneo sin cambiar el modelo de bitácora.

## Flujo

1. El guardia escanea y ve la decisión.
2. Toma la foto de la persona y, si aplica, la del vehículo.
3. Al confirmar, la app sube las fotos en paralelo y confirma sin esperar.
4. Si la subida falla, reintenta una vez y marca el ingreso como sin foto.

## Almacenamiento

- Se reutiliza `asset-storage.service.ts` (`local` o `s3`).
- Clave: `scans/{communityId}/{yyyy}/{mm}/{scanId}-{kind}.jpg`.
- Se guarda una sola imagen comprimida (JPEG ≤ ~300 KB); el visor escala.
- `PUT`/`DELETE` usan el mismo servicio que los logos.

## Validación

- Tamaño máximo por foto: 1 MB (límite por petición, no el global de 500 KB).
- Tipo real por magic bytes: JPEG, PNG o WEBP.
- El escaneo debe existir, ser del guardia y tener menos de 10 minutos.
- Reintento de captura: reemplaza por la clave única `(scan_id, kind)` y borra el
  objeto anterior.

## Acceso

- Subida: guardia dueño del escaneo.
- Lectura: `community_admin`, `org_admin`, `operator` de la comunidad; guardia
  solo sus escaneos. Plataforma en solo lectura.
- Entrega por `GET /api/scan-photos/:id/content`, sin URL pública.

## Retención

- Purga diaria en el worker de retención: filas y objetos con `createdAt` mayor a
  `PHOTO_RETENTION_DAYS` (30).
- `PHOTO_RETENTION_ENABLED` separado de `RETENTION_WRITE_ENABLED`; el barrido de
  datos puede seguir en dry run mientras las fotos se purgan.
- En S3, lifecycle de 30 días como respaldo.

## Pruebas

- Unitarias: validación de tipo y tamaño, corte de retención, clave de objeto.
- Integración: subida, autorización por comunidad, reemplazo, entrega y purga.
- Manual en dispositivo: permiso denegado, poca luz, red intermitente.
