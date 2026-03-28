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

export const tipoPessoaEnum = pgEnum('tipo_pessoa', ['Juridica', 'Fisica'])
export const supplierStatusEnum = pgEnum('supplier_status', ['Ativo', 'Inativo'])
export const tipoContaEnum = pgEnum('tipo_conta', ['Corrente', 'Poupanca'])

export const suppliers = pgTable(
  'suppliers',
  {
    id: serial('id').primaryKey(),
    tipoPessoa: tipoPessoaEnum('tipo_pessoa'),
    razaoSocial: text('razao_social'),
    nomeFantasia: text('nome_fantasia'),
    documento: text('documento').unique(),
    inscricaoEstadual: text('inscricao_estadual'),
    inscricaoMunicipal: text('inscricao_municipal'),
    endereco: text('endereco'),
    numero: text('numero'),
    complemento: text('complemento'),
    bairro: text('bairro'),
    cidade: text('cidade'),
    estado: text('estado'),
    cep: text('cep'),
    email: text('email'),
    telefone: text('telefone'),
    celular: text('celular'),
    contatoResponsavel: text('contato_responsavel'),
    banco: text('banco'),
    agencia: text('agencia'),
    conta: text('conta'),
    tipoConta: tipoContaEnum('tipo_conta'),
    pix: text('pix'),
    categoria: text('categoria'),
    observacoes: text('observacoes'),
    status: supplierStatusEnum('status').default('Ativo').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('suppliers_documento_idx').on(table.documento),
    index('suppliers_razao_social_idx').on(table.razaoSocial),
    index('suppliers_status_idx').on(table.status),
  ]
)

export const supplierContactTypeEnum = pgEnum('supplier_contact_type', [
  'phone',
  'email',
  'whatsapp',
])

export const supplierExtraContacts = pgTable(
  'supplier_extra_contacts',
  {
    id: serial('id').primaryKey(),
    supplierId: integer('supplier_id')
      .notNull()
      .references(() => suppliers.id, { onDelete: 'cascade' }),
    contactType: supplierContactTypeEnum('contact_type').notNull(),
    value: text('value').notNull(),
  },
  (table) => [index('supplier_extra_contacts_supplier_id_idx').on(table.supplierId)]
)

export const supplierAttachments = pgTable(
  'supplier_attachments',
  {
    id: serial('id').primaryKey(),
    supplierId: integer('supplier_id')
      .notNull()
      .references(() => suppliers.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('supplier_attachments_supplier_id_idx').on(table.supplierId)]
)

export const supplierContractStatusEnum = pgEnum('supplier_contract_status', [
  'Ativo',
  'Inativo',
  'Suspenso',
  'Encerrado',
])

export const supplierContracts = pgTable(
  'supplier_contracts',
  {
    id: serial('id').primaryKey(),
    supplierId: integer('supplier_id')
      .notNull()
      .references(() => suppliers.id, { onDelete: 'cascade' }),
    contractNumber: text('contract_number'),
    title: text('title').notNull(),
    description: text('description'),
    contractType: text('contract_type'),
    contractValue: numeric('contract_value', { precision: 12, scale: 2 }),
    monthlyValue: numeric('monthly_value', { precision: 12, scale: 2 }),
    unitType: text('unit_type'),
    totalQuantity: numeric('total_quantity', { precision: 10, scale: 2 }),
    consumedQuantity: numeric('consumed_quantity', { precision: 10, scale: 2 }).default('0'),
    startDate: timestamp('start_date', { withTimezone: true }).notNull(),
    endDate: timestamp('end_date', { withTimezone: true }).notNull(),
    status: supplierContractStatusEnum('status').default('Ativo').notNull(),
    progressPercentage: integer('progress_percentage').default(0),
    paymentTerms: text('payment_terms'),
    deliveryTerms: text('delivery_terms'),
    observations: text('observations'),
    notificationCount: integer('notification_count').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('supplier_contracts_supplier_id_idx').on(table.supplierId),
    index('supplier_contracts_status_idx').on(table.status),
    index('supplier_contracts_start_date_idx').on(table.startDate),
    index('supplier_contracts_end_date_idx').on(table.endDate),
  ]
)

export const supplierContractAttachments = pgTable(
  'supplier_contract_attachments',
  {
    id: serial('id').primaryKey(),
    contractId: integer('contract_id')
      .notNull()
      .references(() => supplierContracts.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('supplier_contract_attachments_contract_id_idx').on(table.contractId)]
)
