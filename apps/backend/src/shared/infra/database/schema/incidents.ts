import {
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { users } from './auth'

export const incidentStatusEnum = pgEnum('incident_status', [
  'Pendente',
  'Em andamento',
  'Concluida',
  'Nao resolvida',
])

export const incidents = pgTable(
  'incidents',
  {
    id: serial('id').primaryKey(),
    incidentType: text('incident_type').notNull(),
    customIncidentType: text('custom_incident_type'),
    driver: text('driver').notNull(),
    location: text('location').notNull(),
    cidade: text('cidade'),
    cep: text('cep'),
    estado: text('estado'),
    date: text('date').notNull(),
    time: text('time').notNull(),
    status: incidentStatusEnum('status').default('Pendente').notNull(),
    description: text('description'),
    value: numeric('value', { precision: 10, scale: 2 }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('incidents_incident_type_idx').on(table.incidentType),
    index('incidents_status_idx').on(table.status),
    index('incidents_user_id_idx').on(table.userId),
    index('incidents_date_idx').on(table.date),
  ]
)

export const incidentAttachments = pgTable(
  'incident_attachments',
  {
    id: serial('id').primaryKey(),
    incidentId: integer('incident_id')
      .notNull()
      .references(() => incidents.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('incident_attachments_incident_id_idx').on(table.incidentId)]
)
