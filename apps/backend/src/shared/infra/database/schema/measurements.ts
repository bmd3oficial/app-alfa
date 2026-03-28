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
import { contracts } from './contracts'
import { drivers } from './fleet'

export const measurementStatusEnum = pgEnum('measurement_status', [
  'Em Aberto',
  'Aprovado',
  'Rejeitado',
  'Finalizado',
])

export const measurements = pgTable(
  'measurements',
  {
    id: serial('id').primaryKey(),
    client: text('client').notNull(),
    contractDate: text('contract_date').notNull(),
    time: text('time'),
    ticket: text('ticket'),
    netWeight: numeric('net_weight', { precision: 10, scale: 2 }),
    finalDisposition: numeric('final_disposition', { precision: 10, scale: 2 }),
    amountToPay: numeric('amount_to_pay', { precision: 10, scale: 2 }).notNull(),
    aliquot: numeric('aliquot', { precision: 5, scale: 2 }).notNull(),
    iss: numeric('iss', { precision: 10, scale: 2 }).notNull(),
    ir: numeric('ir', { precision: 10, scale: 2 }).notNull(),
    driver: text('driver').notNull(),
    driverId: integer('driver_id').references(() => drivers.id, { onDelete: 'set null' }),
    tipoMedicao: text('tipo_medicao'),
    plate: text('plate').notNull(),
    kmInicial: numeric('km_inicial', { precision: 8, scale: 2 }),
    kmFinal: numeric('km_final', { precision: 8, scale: 2 }),
    custoViagem: numeric('custo_viagem', { precision: 10, scale: 2 }),
    pricePerTon: numeric('price_per_ton', { precision: 10, scale: 2 }),
    issRate: numeric('iss_rate', { precision: 5, scale: 2 }),
    irRate: numeric('ir_rate', { precision: 5, scale: 2 }),
    contractId: integer('contract_id').references(() => contracts.id, { onDelete: 'set null' }),
    observations: text('observations'),
    status: measurementStatusEnum('status').default('Em Aberto').notNull(),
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
    index('measurements_contract_id_idx').on(table.contractId),
    index('measurements_user_id_idx').on(table.userId),
    index('measurements_driver_id_idx').on(table.driverId),
    index('measurements_status_idx').on(table.status),
    index('measurements_contract_date_idx').on(table.contractDate),
    index('measurements_plate_idx').on(table.plate),
  ]
)

export const measurementAttachments = pgTable(
  'measurement_attachments',
  {
    id: serial('id').primaryKey(),
    measurementId: integer('measurement_id')
      .notNull()
      .references(() => measurements.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('measurement_attachments_measurement_id_idx').on(table.measurementId)]
)
