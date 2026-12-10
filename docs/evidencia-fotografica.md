# Evidencia fotográfica de ingresos

Registro opcional de una foto de la persona, del vehículo (si el pase declara
placa) y de hasta tres fotos extra de lo que el guardia quiera dejar como
evidencia, en el momento del ingreso. Es evidencia de auditoría: **no** se usa
para reconocimiento facial ni biometría.

## Flujo

1. El guardia escanea el QR y ve la pantalla de decisión.
2. Puede tomar **persona**, **vehículo** (sólo si el pase trae placa) y hasta
   **tres fotos extra**. Los disparadores son baldosas cuadradas que se leen por
   íconos —cámara + persona, cámara + carro, cámara + más—; la extra suma con
   puntos cuántas van.
3. Al confirmar, la app sube las fotos **sin bloquear** el ingreso. Si falla la
   cámara, el permiso o la red, el ingreso se registra igual y queda marcado como
   sin foto.
4. En el dashboard, el detalle de la bitácora muestra la sección **Evidencia** con
   miniaturas y visor.

## Dónde se guardan

Se reutiliza el almacenamiento de assets (`ASSET_STORAGE`):

| Modo  | Configuración                   | Ruta                                                          |
| ----- | ------------------------------- | ------------------------------------------------------------- |
| Local | `ASSET_STORAGE=local` (default) | `ASSET_LOCAL_DIR` (default `uploads`) relativo al cwd del API |
| S3    | `ASSET_STORAGE=s3` + `S3_*`     | Bucket `S3_BUCKET`                                            |

Clave del objeto:

```
scans/{communityId}/{yyyy}/{mm}/{scanId}-{person|vehicle}.jpg
scans/{communityId}/{yyyy}/{mm}/{scanId}-extra-{1..3}.jpg
```

En desarrollo quedan en `server/api/uploads/` (ignorado por git). En staging viven
en el volumen Docker `assets-data:/data/uploads`. En producción con varias
comunidades conviene S3 + lifecycle de 30 días.

## Variables de entorno

```env
PHOTO_MAX_BYTES=1048576        # límite por foto
PHOTO_RETENTION_DAYS=30        # retención
PHOTO_RETENTION_ENABLED=true   # interruptor propio de la purga
```

`PHOTO_RETENTION_ENABLED` es independiente de `RETENTION_WRITE_ENABLED` (el
barrido de datos puede seguir en dry-run mientras las fotos se purgan).

## Validaciones y permisos

- Tipo real por **magic bytes**: JPEG, PNG o WEBP.
- Tamaño máximo por foto: 1 MB (límite por petición, no el global de 500 KB).
- El escaneo debe existir, ser **del guardia** que lo hizo y tener **menos de 10
  minutos**.
- Una recaptura de persona o vehículo **reemplaza** la anterior y borra el
  objeto previo.
- Las fotos **extra** se suman hasta tres por escaneo: la cuarta responde
  `409 extra_photos_limit`. Cada una guarda su propio objeto.
- La comunidad puede apagar la evidencia con `communities.evidence_mode = 'off'`
  (valores: `off`, `suggested`, `required`; default `suggested`).
- Entrega del contenido: `GET /api/scan-photos/:id/content`, autenticado y con
  alcance por comunidad. No hay URL pública. Administradores y operadores de la
  comunidad pueden ver; el guardia sólo sus escaneos; plataforma en lectura.

## Retención

El worker de retención corre a diario y borra objetos y filas con más de
`PHOTO_RETENTION_DAYS`. En S3 se recomienda además una **lifecycle rule** de 30
días como respaldo.

## API

```
POST /api/access/scans/:id/photos?kind=person|vehicle|extra   (guardia)
GET  /api/access/scans/:id/photos                       (metadatos)
GET  /api/scan-photos/:id/content                        (imagen)
```

La subida acepta **multipart** (campo `file`) y **JSON base64** (`{ image, kind }`).
La app usa JSON base64: en Expo Go el multipart con `file://` no salía del
teléfono.

## App de guardia

- Captura con `expo-camera` (`takePictureAsync`, calidad 0.35, base64) — no agrega
  módulos nativos nuevos.
- La cámara de evidencia tiene **flash** y **sonido**; el sonido del obturador se
  controla con `shutterSound` de `takePictureAsync` (el prop `mute` sólo aplica a
  video).
- Las preferencias de flash y sonido se guardan en el dispositivo (SecureStore) y
  se releen al abrir la cámara: el último ajuste queda para las siguientes fotos.

## Costo

Supuestos: persona 220 KB, vehículo 300 KB en 35 % de los ingresos ⇒ ~325 KB por
ingreso. A 30 días:

| Ingresos/día | GB en 30 días | S3 Standard/mes aprox. |
| -----------: | ------------: | ---------------------: |
|          500 |           4,9 |                  $0,11 |
|        1.000 |           9,8 |                  $0,23 |
|        2.000 |          19,5 |                  $0,45 |

Más los PUT (≈$0,30/mes a 2.000/día). El disco local cuesta lo mismo en GB, pero no
escala a varias comunidades ni trae lifecycle.

## Problemas conocidos

- **Multipart en Expo Go**: no llegaba ninguna petición al API; se resolvió con
  base64 JSON.
- **Flash y sonido**: `mute` de `CameraView` es para video; para la foto se usa
  `shutterSound`.
- **`evidence_mode`**: existe en base y API, pero todavía no hay pantalla de
  configuración; se cambia por base de datos.

## Archivos clave

- `server/api/src/routes/scan-photos.routes.ts`
- `server/api/src/services/scan-photo.service.ts`
- `packages/database/migrations/0044_scan_photos.sql`
- `packages/database/migrations/0050_scan_extra_photos.sql`
- `apps/zima-qr-access/src/components/evidence-capture.tsx`
- `apps/dashboard/src/components/admin/ScanEvidence.tsx`
