-- Representante legal como dato informativo de la organización.
-- Deja de depender de una persona/miembro del sistema, pero conserva
-- legal_representative_person_id para no romper datos históricos.

ALTER TABLE "organizations"
  ADD COLUMN IF NOT EXISTS "legal_representative_name" varchar(40),
  ADD COLUMN IF NOT EXISTS "legal_representative_document" varchar(10),
  ADD COLUMN IF NOT EXISTS "legal_representative_phone" varchar(17);

UPDATE "organizations" AS o
SET
  "legal_representative_name" = COALESCE(
    o."legal_representative_name",
    NULLIF(trim(concat_ws(' ', p."first_name", p."last_name")), '')
  ),
  "legal_representative_document" = COALESCE(
    o."legal_representative_document",
    p."document_number"
  ),
  "legal_representative_phone" = COALESCE(
    o."legal_representative_phone",
    p."phone"
  )
FROM "people" AS p
WHERE o."legal_representative_person_id" = p."id"
  AND o."legal_representative_name" IS NULL;

-- Rollback (ejecutar a mano si hay que volver atrás):
--   ALTER TABLE "organizations"
--     DROP COLUMN IF EXISTS "legal_representative_name",
--     DROP COLUMN IF EXISTS "legal_representative_document",
--     DROP COLUMN IF EXISTS "legal_representative_phone";
