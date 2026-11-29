-- Evidencia fotográfica de los ingresos.
--
-- Cada escaneo puede tener una foto de la persona y una del vehículo. Las fotos
-- viven en el almacenamiento de assets (local o S3) y la tabla guarda la clave y
-- los metadatos. La purga es por edad, no por organización.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'scan_photo_kind') THEN
    CREATE TYPE "scan_photo_kind" AS ENUM ('person', 'vehicle');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "scan_photos" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "scan_id" uuid NOT NULL REFERENCES "pass_scans"("id") ON DELETE CASCADE,
  "kind" "scan_photo_kind" NOT NULL,
  "storage_key" varchar(500) NOT NULL,
  "mime_type" varchar(100) NOT NULL,
  "size_bytes" integer NOT NULL,
  "checksum" varchar(128),
  "uploaded_by_person_id" uuid REFERENCES "people"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "scan_photos_scan_kind_idx"
  ON "scan_photos" ("scan_id", "kind");

CREATE INDEX IF NOT EXISTS "scan_photos_created_idx"
  ON "scan_photos" ("created_at");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'communities'
      AND column_name = 'evidence_mode'
  ) THEN
    ALTER TABLE "communities"
      ADD COLUMN "evidence_mode" varchar(20) NOT NULL DEFAULT 'suggested';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'communities_evidence_mode_check'
  ) THEN
    ALTER TABLE "communities"
      ADD CONSTRAINT "communities_evidence_mode_check"
      CHECK ("evidence_mode" IN ('off', 'suggested', 'required'));
  END IF;
END $$;

-- Rollback (ejecutar a mano si hay que volver atrás):
--   DROP INDEX IF EXISTS "scan_photos_created_idx";
--   DROP INDEX IF EXISTS "scan_photos_scan_kind_idx";
--   DROP TABLE IF EXISTS "scan_photos";
--   DROP TYPE IF EXISTS "scan_photo_kind";
--   ALTER TABLE "communities" DROP CONSTRAINT IF EXISTS "communities_evidence_mode_check";
--   ALTER TABLE "communities" DROP COLUMN IF EXISTS "evidence_mode";
