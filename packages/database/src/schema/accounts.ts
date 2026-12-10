import {
  pgTable,
  uuid,
  varchar,
  boolean,
  timestamp,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { organizations } from './organizations';
import { people } from './people';

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    personId: uuid('person_id')
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    /**
     * Organización que dio de alta la cuenta.
     *
     * Sin asignaciones la persona seguiría siendo invisible para su
     * administrador, así que el registro se ancla acá y no en la membresía.
     */
    organizationId: uuid('organization_id').references(() => organizations.id, {
      onDelete: 'set null',
    }),
    email: varchar('email', { length: 255 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    active: boolean('active').notNull().default(true),
    /**
     * Obliga a definir una contraseña nueva en el próximo ingreso.
     *
     * Lo marca el administrador cuando entrega una contraseña temporal; la
     * cuenta no puede seguir usándola sin cambiarla.
     */
    mustChangePassword: boolean('must_change_password').notNull().default(false),
    /**
     * Cuándo la persona eligió su contraseña por primera vez.
     *
     * Un alta hecha por el administrador nace en `null`: la cuenta existe pero
     * nadie puede entrar hasta consumir el enlace de activación.
     */
    activatedAt: timestamp('activated_at', { withTimezone: true }),
    isPlatformAdmin: boolean('is_platform_admin').notNull().default(false),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    emailIdx: uniqueIndex('accounts_email_idx').on(table.email),
    personIdx: uniqueIndex('accounts_person_idx').on(table.personId),
    organizationIdx: index('accounts_organization_idx').on(table.organizationId),
  }),
);
