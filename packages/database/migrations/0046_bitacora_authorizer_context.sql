-- Contexto del autorizador en la bitácora.
--
-- Solo con el nombre no se distingue entre dos personas homónimas de unidades
-- distintas. Se guarda un snapshot de la unidad de residencia, el documento y el
-- teléfono de quien autorizó. Las entradas anteriores quedan nulas y la API los
-- resuelve en lectura mientras la persona exista.

ALTER TABLE "bitacora_entries" ADD COLUMN IF NOT EXISTS "authorized_by_unit_path" varchar(500);
ALTER TABLE "bitacora_entries" ADD COLUMN IF NOT EXISTS "authorized_by_document" varchar(50);
ALTER TABLE "bitacora_entries" ADD COLUMN IF NOT EXISTS "authorized_by_phone" varchar(30);

-- Rollback (ejecutar a mano si hay que volver atrás):
--   ALTER TABLE "bitacora_entries" DROP COLUMN IF EXISTS "authorized_by_phone";
--   ALTER TABLE "bitacora_entries" DROP COLUMN IF EXISTS "authorized_by_document";
--   ALTER TABLE "bitacora_entries" DROP COLUMN IF EXISTS "authorized_by_unit_path";
