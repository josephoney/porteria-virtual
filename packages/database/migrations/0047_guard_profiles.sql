-- Perfil operativo del guardia.
--
-- Datos que no son del visitante ni de la cuenta: RH, jefe y contacto de
-- emergencia. Vive por persona (no por comunidad) y se completa desde el alta o
-- desde el perfil del guardia.

CREATE TABLE IF NOT EXISTS "guard_profiles" (
  "person_id" uuid PRIMARY KEY REFERENCES "people"("id") ON DELETE CASCADE,
  "blood_type" varchar(8),
  "supervisor_name" varchar(120),
  "supervisor_phone" varchar(30),
  "emergency_contact_name" varchar(120),
  "emergency_contact_phone" varchar(30),
  "updated_by_person_id" uuid REFERENCES "people"("id") ON DELETE SET NULL,
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

-- Rollback (ejecutar a mano si hay que volver atrás):
--   DROP TABLE IF EXISTS "guard_profiles";
