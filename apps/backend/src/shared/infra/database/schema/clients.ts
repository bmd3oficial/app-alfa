import { index, integer, pgEnum, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

export const clientStatusEnum = pgEnum('client_status', ['Ativo', 'Inativo'])

export const clients = pgTable(
  'clients',
  {
    id: serial('id').primaryKey(),
    razaoSocial: text('razao_social'),
    cnpj: text('cnpj').unique(),
    inscricaoEstadual: text('inscricao_estadual'),
    endereco: text('endereco'),
    numero: text('numero'),
    bairro: text('bairro'),
    cidade: text('cidade'),
    estado: text('estado'),
    cep: text('cep'),
    email: text('email'),
    telefone: text('telefone'),
    observacoes: text('observacoes'),
    status: clientStatusEnum('status').default('Ativo').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('clients_cnpj_idx').on(table.cnpj),
    index('clients_razao_social_idx').on(table.razaoSocial),
    index('clients_status_idx').on(table.status),
  ]
)

export const contactTypeEnum = pgEnum('contact_type', ['phone', 'email', 'whatsapp'])

export const clientExtraContacts = pgTable(
  'client_extra_contacts',
  {
    id: serial('id').primaryKey(),
    clientId: integer('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    contactType: contactTypeEnum('contact_type').notNull(),
    value: text('value').notNull(),
  },
  (table) => [index('client_extra_contacts_client_id_idx').on(table.clientId)]
)

export const clientAttachments = pgTable(
  'client_attachments',
  {
    id: serial('id').primaryKey(),
    clientId: integer('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('client_attachments_client_id_idx').on(table.clientId)]
)
