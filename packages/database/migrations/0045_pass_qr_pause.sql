-- Pausa del QR después de una denegación.
--
-- Cuando el guardia deniega una entrada, el pase sigue `active` pero su QR deja
-- de autorizar hasta que el residente lo reactive. La pausa es un estado aparte
-- del `status`: no altera fechas, usos ni presencia.

ALTER TABLE "access_passes" ADD COLUMN IF NOT EXISTS "qr_paused_at" timestamptz;
ALTER TABLE "access_passes" ADD COLUMN IF NOT EXISTS "qr_paused_reason" varchar(40);

CREATE INDEX IF NOT EXISTS "access_pass_qr_paused_idx"
  ON "access_passes" ("qr_paused_at")
  WHERE "qr_paused_at" IS NOT NULL;

-- Rollback (ejecutar a mano si hay que volver atrás):
--   DROP INDEX IF EXISTS "access_pass_qr_paused_idx";
--   ALTER TABLE "access_passes" DROP COLUMN IF EXISTS "qr_paused_reason";
--   ALTER TABLE "access_passes" DROP COLUMN IF EXISTS "qr_paused_at";
