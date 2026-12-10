# Proposal: Evidencia fotográfica extra en el escaneo

## Why

La evidencia de un escaneo se queda corta en la puerta:

- **Sólo hay dos fotos.** Persona y, si el pase declara placa, vehículo. Cuando el guardia
  necesita dejar constancia de algo más —el documento, la carga, un acompañante, el estado de un
  vehículo— no tiene dónde: la foto se pierde y la observación escrita no la reemplaza.
- **Los botones piden leer.** Las baldosas actuales llevan "Foto persona" y "Foto vehículo" en
  texto; con íconos se reconoce de un vistazo qué se retrata y el control cabe cuadrado.
- **No hay tope visible.** Sin un límite explícito, sumar fotos podría crecer sin control y
  encarecer el almacenamiento sin que nadie lo decida.
- **La decisión queda bajo el scroll.** El cierre gastaba una franja propia de 44 puntos y los
  botones vivían al final del cuerpo: en un pase con acompañantes, "Denegar ingreso" pedía bajar
  hasta el fondo de la hoja.

## What Changes

- **Hasta tres fotos extra por escaneo.** Una tercera baldosa (cámara + más) suma una foto por
  captura; cada una se guarda como fila nueva con `kind = 'extra'` y aparece en el orden en que se
  tomó, junto a la de la persona. La cuarta responde `409` con `code = extra_photos_limit`.
- **El índice deja de ser único.** `scan_photos_scan_kind_idx` pasa a índice simple: las fotos
  extra comparten `(scan_id, kind)`. Persona y vehículo siguen siendo una sola foto: el servicio
  actualiza la fila existente y borra el objeto previo.
- **Baldosas sólo con íconos.** Se quita el texto de las tres: cámara + persona, cámara + carro y
  cámara + más. La etiqueta se conserva como nombre accesible, los íconos crecen a 36 px para
  llenar la baldosa de 92 px y la extra muestra con puntos cuántas van (1 a 3) y se apaga al
  llegar al tope.
- **La bitácora rotula la extra.** El visor de evidencia del dashboard reconoce `extra` y la
  rotula "Extra".
- **La decisión no depende del scroll.** Los botones de registrar y denegar se fijan al pie de la
  hoja y el cierre se muda a la fila de insignias, así se ven completos sin desplazar el cuerpo
  (destino, acompañantes, evidencia y novedad).

## Non-goals

- No se agrega borrado de fotos desde la app: la evidencia se suma y la antigüedad la resuelve la
  retención.
- No cambia `evidenceMode` ni la obligatoriedad por comunidad.
- No hay reemplazo para las extra: recapturar persona o vehículo sí reemplaza; una extra nueva
  siempre se suma hasta el tope.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `scan-photo-evidence`: "Scan photos" suma las fotos extra y su tope; "Validation" agrega el
  límite; "Dashboard evidence" muestra la extra; "Capture controls" describe las baldosas sólo
  con íconos, la baldosa de extra con puntos y las acciones fijas al pie de la hoja.

## Impact

- `packages/database/src/schema/scan-photos.ts`
- `packages/database/migrations/0050_scan_extra_photos.sql`
- `server/api/src/services/scan-photo.service.ts`
- `server/api/src/routes/scan-photos.routes.ts`
- `server/api/test/scan-photos.integration.test.ts`
- `apps/zima-qr-access/src/api/access.ts`
- `apps/zima-qr-access/src/components/evidence-capture.tsx`
- `apps/zima-qr-access/src/components/evidence-icons.tsx`
- `apps/zima-qr-access/src/screens/guard-scan.tsx`
- `apps/dashboard/src/components/admin/ScanEvidence.tsx`
- `docs/evidencia-fotografica.md`
