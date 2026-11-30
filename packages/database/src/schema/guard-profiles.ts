import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { people } from './people';

/**
 * Perfil operativo del guardia: RH, jefe y contacto de emergencia. Es uno a uno
 * con la persona; la visibilidad se resuelve por membresía en la comunidad.
 */
export const guardProfiles = pgTable('guard_profiles', {
  personId: uuid('person_id')
    .primaryKey()
    .references(() => people.id, { onDelete: 'cascade' }),
  bloodType: varchar('blood_type', { length: 8 }),
  supervisorName: varchar('supervisor_name', { length: 120 }),
  supervisorPhone: varchar('supervisor_phone', { length: 30 }),
  emergencyContactName: varchar('emergency_contact_name', { length: 120 }),
  emergencyContactPhone: varchar('emergency_contact_phone', { length: 30 }),
  updatedByPersonId: uuid('updated_by_person_id').references(() => people.id, {
    onDelete: 'set null',
  }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
