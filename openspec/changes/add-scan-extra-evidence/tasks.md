# Tasks: Evidencia fotográfica extra en el escaneo

## 1. Base de datos

- [x] 1.1 `scanPhotoKindEnum` suma `extra` y `scan_photos_scan_kind_idx` deja de ser único
      (`packages/database/src/schema/scan-photos.ts`).
- [x] 1.2 Migración `0050_scan_extra_photos.sql` con `ALTER TYPE ... ADD VALUE 'extra'` y el
      índice simple, registrada en el journal y aplicada en el dev
      (`enum: person,vehicle,extra`, índice `btree (scan_id, kind)` verificado por consulta).

## 2. Servidor

- [x] 2.1 `saveScanPhoto` acepta `kind = 'extra'`: cuenta las existentes, corta en tres con
      `extra_photos_limit`, guarda cada una en su propia clave (`-extra-{n}`) y las inserta sin
      reemplazar (`scan-photo.service.ts`).
- [x] 2.2 Persona y vehículo mantienen el reemplazo sin `onConflictDoUpdate`: se busca la fila,
      se actualiza y se borra el objeto previo.
- [x] 2.3 El listado devuelve las fotos en orden de captura (`orderBy createdAt, id`).
- [x] 2.4 La ruta valida `person | vehicle | extra` y mapea `extra_photos_limit` a `409`
      (`scan-photos.routes.ts`).
- [x] 2.5 Prueba de integración: tres extra suman y la cuarta da `409 extra_photos_limit`, cada
      una con su propia clave (`scan-photos.integration.test.ts`).

## 3. App del guardia

- [x] 3.1 `uploadScanPhoto` acepta `extra` (`src/api/access.ts`).
- [x] 3.2 Las baldosas muestran sólo íconos (cámara + persona, cámara + carro, cámara + más);
      la etiqueta queda como nombre accesible (`evidence-capture.tsx`, `evidence-icons.tsx`).
- [x] 3.2.1 Los íconos de la baldosa crecen a 36 px para llenar los 92 px del botón.
- [x] 3.3 La baldosa extra suma una foto por captura, dibuja tres puntos con las que van y se
      apaga al llegar al tope; si el servidor responde `extra_photos_limit` la marca llena sin
      mostrar error.
- [x] 3.4 El escaneo ofrece la baldosa extra junto a persona y vehículo, con la fila en `wrap`
      para pantallas angostas (`src/screens/guard-scan.tsx`).
- [x] 3.5 Las acciones de registrar y denegar quedan fijas al pie de la hoja y el cierre pasa a la
      fila de insignias con 32 puntos visibles más `hitSlop`, para verlas completas sin bajar
      (`src/screens/guard-scan.tsx`).

## 4. Dashboard

- [x] 4.1 El visor de evidencia reconoce `extra` y la rotula "Extra"
      (`apps/dashboard/src/components/admin/ScanEvidence.tsx`).

## 5. Documentación

- [x] 5.1 `docs/evidencia-fotografica.md` describe las fotos extra, su tope, la clave del objeto
      y el `kind` nuevo.

## 6. Verificación

- [x] 6.1 Gates: `tsc` de base de datos, shared y API, `tsc --noEmit` de la app, `tsc -b` del
      dashboard, eslint, prettier y `openspec validate --strict`.
- [ ] 6.2 En el dispositivo: escanear un pase, tomar persona y tres extra, y confirmar en la
      bitácora las cuatro miniaturas.
