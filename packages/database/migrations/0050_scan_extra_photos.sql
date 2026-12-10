-- Fotos extra de evidencia.
--
-- Hasta ahora cada escaneo guardaba una foto de la persona y una del vehículo,
-- con un índice único por (scan_id, kind) que hacía de la recaptura un
-- reemplazo. El guardia puede sumar hasta tres fotos extra del mismo escaneo
-- (documento, carga, acompañantes) y esas filas comparten el tipo `extra`, así
-- que el índice deja de ser único. La persona y el vehículo siguen siendo una
-- sola foto cada uno: el reemplazo lo resuelve el servicio.

ALTER TYPE "scan_photo_kind" ADD VALUE IF NOT EXISTS 'extra';

DROP INDEX IF EXISTS "scan_photos_scan_kind_idx";

CREATE INDEX IF NOT EXISTS "scan_photos_scan_kind_idx"
  ON "scan_photos" ("scan_id", "kind");

-- Rollback (ejecutar a mano si hay que volver atrás):
--   DELETE FROM "scan_photos" WHERE "kind" = 'extra';
--   DROP INDEX IF EXISTS "scan_photos_scan_kind_idx";
--   CREATE UNIQUE INDEX IF NOT EXISTS "scan_photos_scan_kind_idx"
--     ON "scan_photos" ("scan_id", "kind");
--   Recrear el tipo sin 'extra' exige recrear la columna: PostgreSQL no quita
--   valores de un enum.
