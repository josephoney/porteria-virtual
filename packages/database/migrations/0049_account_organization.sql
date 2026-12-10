-- La cuenta se ancla a la organización que la dio de alta.
--
-- La lista de usuarios se armaba uniendo membresías, así que quitar la última
-- asignación hacía desaparecer a la persona de la pantalla y no quedaba forma
-- de volver a asignarle un rol. Con la organización en la cuenta, la persona
-- sigue en el registro de la organización y solo queda "sin rol".

ALTER TABLE "accounts"
  ADD COLUMN IF NOT EXISTS "organization_id" uuid
  REFERENCES "organizations"("id") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS "accounts_organization_idx" ON "accounts" ("organization_id");

-- Relleno: cada cuenta hereda la organización de su primera membresía.
UPDATE "accounts" AS a
SET "organization_id" = m."organization_id"
FROM (
  SELECT DISTINCT ON (person_id) person_id, organization_id
  FROM "memberships"
  ORDER BY person_id, created_at
) AS m
WHERE m.person_id = a."person_id"
  AND a."organization_id" IS NULL;

-- Rollback (ejecutar a mano si hay que volver atrás):
--   DROP INDEX IF EXISTS "accounts_organization_idx";
--   ALTER TABLE "accounts" DROP COLUMN IF EXISTS "organization_id";
