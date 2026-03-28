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

export const accountCategories = pgTable(
  'account_categories',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull().unique(),
    description: text('description'),
    isActive: boolean('is_active').default(true).notNull(),
    color: text('color'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('account_categories_name_idx').on(table.name)]
)

export const costCenters = pgTable(
  'cost_centers',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    description: text('description'),
    isActive: boolean('is_active').default(true).notNull(),
    budget: numeric('budget', { precision: 12, scale: 2 }),
    manager: text('manager'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('cost_centers_code_idx').on(table.code),
    index('cost_centers_name_idx').on(table.name),
  ]
)

export const bankAccounts = pgTable(
  'bank_accounts',
  {
    id: serial('id').primaryKey(),
    bankName: text('bank_name').notNull(),
    bankImage: text('bank_image'),
    accountNumber: text('account_number').notNull(),
    agency: text('agency').notNull(),
    accountType: text('account_type').notNull(),
    description: text('description'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('bank_accounts_bank_name_idx').on(table.bankName),
    index('bank_accounts_is_active_idx').on(table.isActive),
  ]
)

export const paymentMethods = pgTable(
  'payment_methods',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    description: text('description'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('payment_methods_name_idx').on(table.name)]
)

export const accountTypeEnum = pgEnum('account_type', ['pagar', 'receber'])
export const accountStatusEnum = pgEnum('account_status', [
  'Pendente',
  'Pago',
  'Vencido',
  'Cancelado',
])

export const accounts = pgTable(
  'accounts',
  {
    id: serial('id').primaryKey(),
    transactionType: text('transaction_type').notNull(),
    responsible: text('responsible').notNull(),
    value: numeric('value', { precision: 10, scale: 2 }).notNull(),
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    provider: text('provider').notNull(),
    accountType: accountTypeEnum('account_type').notNull(),
    status: accountStatusEnum('status').default('Pendente').notNull(),
    paymentDate: timestamp('payment_date', { withTimezone: true }),
    paymentAccount: text('payment_account'),
    interest: numeric('interest', { precision: 10, scale: 2 }).default('0'),
    fine: numeric('fine', { precision: 10, scale: 2 }).default('0'),
    discount: numeric('discount', { precision: 10, scale: 2 }).default('0'),
    amountPaid: numeric('amount_paid', { precision: 10, scale: 2 }),
    description: text('description'),
    paymentMethod: text('payment_method'),
    referenceNumber: text('reference_number'),
    category: text('category'),
    costCenter: text('cost_center'),
    installments: text('installments'),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
  },
  (table) => [
    index('accounts_due_date_idx').on(table.dueDate),
    index('accounts_account_type_idx').on(table.accountType),
    index('accounts_status_idx').on(table.status),
    index('accounts_user_id_idx').on(table.userId),
  ]
)

export const accountAttachments = pgTable(
  'account_attachments',
  {
    id: serial('id').primaryKey(),
    accountId: integer('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('account_attachments_account_id_idx').on(table.accountId)]
)

export const transactionTypeEnum = pgEnum('transaction_type', ['ENTRADA', 'SAIDA'])
export const transactionStatusEnum = pgEnum('transaction_status', [
  'Em Aberto',
  'Pago',
  'Vencido',
  'Cancelado',
])

export const transactions = pgTable(
  'transactions',
  {
    id: serial('id').primaryKey(),
    transactionType: transactionTypeEnum('transaction_type').notNull(),
    category: text('category').notNull(),
    amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
    percentage: text('percentage').default('0'),
    description: text('description'),
    transactionDate: timestamp('transaction_date', { withTimezone: true }).notNull(),
    paymentMethodId: integer('payment_method_id').references(() => paymentMethods.id, {
      onDelete: 'set null',
    }),
    bankAccountId: integer('bank_account_id').references(() => bankAccounts.id, {
      onDelete: 'set null',
    }),
    costCenterId: integer('cost_center_id').references(() => costCenters.id, {
      onDelete: 'set null',
    }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    isInstallment: boolean('is_installment').default(false).notNull(),
    isRecurring: boolean('is_recurring').default(false).notNull(),
    recurrenceMonths: integer('recurrence_months'),
    status: transactionStatusEnum('status').default('Em Aberto').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('transactions_transaction_type_idx').on(table.transactionType),
    index('transactions_transaction_date_idx').on(table.transactionDate),
    index('transactions_status_idx').on(table.status),
    index('transactions_user_id_idx').on(table.userId),
    index('transactions_payment_method_id_idx').on(table.paymentMethodId),
    index('transactions_bank_account_id_idx').on(table.bankAccountId),
    index('transactions_cost_center_id_idx').on(table.costCenterId),
  ]
)

export const transactionAttachments = pgTable(
  'transaction_attachments',
  {
    id: serial('id').primaryKey(),
    transactionId: integer('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('transaction_attachments_transaction_id_idx').on(table.transactionId)]
)

export const installmentStatusEnum = pgEnum('installment_status', [
  'Em Aberto',
  'Paga',
  'Vencida',
  'Cancelada',
])

export const installments = pgTable(
  'installments',
  {
    id: serial('id').primaryKey(),
    transactionId: integer('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    installmentNumber: integer('installment_number').notNull(),
    amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    status: installmentStatusEnum('status').default('Em Aberto').notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('installments_transaction_id_idx').on(table.transactionId),
    index('installments_due_date_idx').on(table.dueDate),
    index('installments_status_idx').on(table.status),
    index('installments_transaction_number_idx').on(table.transactionId, table.installmentNumber),
  ]
)
