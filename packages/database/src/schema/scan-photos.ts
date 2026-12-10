import { index, integer, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { people } from './people';
import { passScans } from './pass-scans';

export const scanPhotoKindEnum = pgEnum('scan_photo_kind', ['person', 'vehicle', 'extra']);

/**
 * Evidencia fotográfica de un escaneo. La persona y el vehículo son una sola
 * foto cada uno: una recaptura reemplaza la anterior. Las fotos `extra` suman
 * hasta tres por escaneo y se guardan en el orden en que se tomaron.
 */
export const scanPhotos = pgTable(
  'scan_photos',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    scanId: uuid('scan_id')
      .notNull()
      .references(() => passScans.id, { onDelete: 'cascade' }),
    kind: scanPhotoKindEnum('kind').notNull(),
    storageKey: varchar('storage_key', { length: 500 }).notNull(),
    mimeType: varchar('mime_type', { length: 100 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    checksum: varchar('checksum', { length: 128 }),
    uploadedByPersonId: uuid('uploaded_by_person_id').references(() => people.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    // Ya no es único: las fotos extra comparten el mismo tipo en un escaneo.
    scanKindIdx: index('scan_photos_scan_kind_idx').on(table.scanId, table.kind),
    createdIdx: index('scan_photos_created_idx').on(table.createdAt),
  }),
);
