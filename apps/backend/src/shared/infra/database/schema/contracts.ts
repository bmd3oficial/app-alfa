import {
  boolean,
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
import { clients } from './clients'

export const contractStatusEnum = pgEnum('contract_status', [
  'Ativo',
  'Inativo',
  'Suspenso',
  'Encerrado',
  'Vencido',
])

export const contracts = pgTable(
  'contracts',
  {
    id: serial('id').primaryKey(),
    contractNumber: text('contract_number'),
    title: text('title').notNull(),
    description: text('description'),
    contractType: text('contract_type'),
    clientId: integer('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'restrict' }),
    contractValue: numeric('contract_value', { precision: 12, scale: 2 }),
    monthlyValue: numeric('monthly_value', { precision: 12, scale: 2 }),
    unitType: text('unit_type'),
    totalQuantity: numeric('total_quantity', { precision: 10, scale: 2 }),
    consumedQuantity: numeric('consumed_quantity', { precision: 10, scale: 2 }).default('0'),
    unitPrice: numeric('unit_price', { precision: 8, scale: 2 }),
    pricePerTon: numeric('price_per_ton', { precision: 10, scale: 2 }),
    issRate: numeric('iss_rate', { precision: 5, scale: 2 }).default('5.00'),
    irRate: numeric('ir_rate', { precision: 5, scale: 2 }).default('1.50'),
    localColeta: text('local_coleta'),
    valorDisposicao: numeric('valor_disposicao', { precision: 10, scale: 2 }),
    valorCobrado: numeric('valor_cobrado', { precision: 10, scale: 2 }),
    valorViagem: numeric('valor_viagem', { precision: 10, scale: 2 }),
    valorKmRodado: numeric('valor_km_rodado', { precision: 10, scale: 2 }),
    aliquota: numeric('aliquota', { precision: 5, scale: 2 }),
    startDate: timestamp('start_date', { withTimezone: true }).notNull(),
    endDate: timestamp('end_date', { withTimezone: true }).notNull(),
    signingDate: timestamp('signing_date', { withTimezone: true }),
    status: contractStatusEnum('status').default('Ativo').notNull(),
    progressPercentage: integer('progress_percentage').default(0),
    paymentTerms: text('payment_terms'),
    deliveryTerms: text('delivery_terms'),
    billingFrequency: text('billing_frequency'),
    observations: text('observations'),
    contractConditions: text('contract_conditions'),
    renewalTerms: text('renewal_terms'),
    notificationCount: integer('notification_count').default(0),
    alertDaysBeforeExpiry: integer('alert_days_before_expiry').default(30),
    autoRenewal: boolean('auto_renewal').default(false),
    renewalPeriodMonths: integer('renewal_period_months'),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    version: integer('version').default(1).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('contracts_contract_number_idx').on(table.contractNumber),
    index('contracts_client_id_idx').on(table.clientId),
    index('contracts_status_idx').on(table.status),
    index('contracts_start_date_idx').on(table.startDate),
    index('contracts_end_date_idx').on(table.endDate),
    index('contracts_user_id_idx').on(table.userId),
  ]
)

export const contractAttachments = pgTable(
  'contract_attachments',
  {
    id: serial('id').primaryKey(),
    contractId: integer('contract_id')
      .notNull()
      .references(() => contracts.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('contract_attachments_contract_id_idx').on(table.contractId)]
)
