import { index, integer, pgEnum, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

export const vehicleStatusEnum = pgEnum('vehicle_status', ['Ativo', 'Inativo'])
export const ipvaStatusEnum = pgEnum('ipva_status', ['Pago', 'Pendente', 'Isento', 'Parcelado'])
export const anttStatusEnum = pgEnum('antt_status', ['Pago', 'Pendente', 'Isento', 'Parcelado'])
export const tacografoStatusEnum = pgEnum('tacografo_status', [
  'Pago',
  'Pendente',
  'Isento',
  'Parcelado',
])

export const vehicles = pgTable(
  'vehicles',
  {
    id: serial('id').primaryKey(),
    tipo: text('tipo').notNull(),
    categoria: text('categoria').notNull(),
    montadora: text('montadora'),
    modelo: text('modelo').notNull(),
    ano: integer('ano'),
    anoModelo: integer('ano_modelo'),
    placa: text('placa').notNull().unique(),
    chassi: text('chassi').notNull().unique(),
    renavam: text('renavam').unique(),
    statusIpva: ipvaStatusEnum('status_ipva').notNull(),
    statusAntt: anttStatusEnum('status_antt'),
    statusTacografo: tacografoStatusEnum('status_tacografo'),
    dataVencimentoIpva: timestamp('data_vencimento_ipva', { withTimezone: true }),
    dataVencimentoAntt: timestamp('data_vencimento_antt', { withTimezone: true }),
    dataVencimentoTacografo: timestamp('data_vencimento_tacografo', { withTimezone: true }),
    observacoes: text('observacoes'),
    status: vehicleStatusEnum('status').default('Ativo').notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('vehicles_placa_idx').on(table.placa),
    index('vehicles_chassi_idx').on(table.chassi),
    index('vehicles_status_idx').on(table.status),
    index('vehicles_deleted_at_idx').on(table.deletedAt),
  ]
)

export const vehicleAttachments = pgTable(
  'vehicle_attachments',
  {
    id: serial('id').primaryKey(),
    vehicleId: integer('vehicle_id')
      .notNull()
      .references(() => vehicles.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('vehicle_attachments_vehicle_id_idx').on(table.vehicleId)]
)

export const driverStatusEnum = pgEnum('driver_status', ['Ativo', 'Inativo'])
export const laudoToxicologicoEnum = pgEnum('laudo_toxicologico', [
  'Aprovado',
  'Reprovado',
  'Pendente',
])

export const drivers = pgTable(
  'drivers',
  {
    id: serial('id').primaryKey(),
    nome: text('nome').notNull(),
    cpf: text('cpf').notNull().unique(),
    email: text('email').notNull().unique(),
    password: text('password').notNull(),
    telefone: text('telefone').notNull(),
    rua: text('rua').notNull(),
    numero: text('numero'),
    cidade: text('cidade'),
    estado: text('estado'),
    cep: text('cep'),
    cnh: text('cnh').notNull(),
    numCnh: text('num_cnh').notNull(),
    vencimentoCnh: timestamp('vencimento_cnh', { withTimezone: true }),
    laudoToxicologico: laudoToxicologicoEnum('laudo_toxicologico').notNull(),
    vencimentoLaudo: timestamp('vencimento_laudo', { withTimezone: true }),
    mopp: text('mopp').notNull(),
    vencimentoMopp: timestamp('vencimento_mopp', { withTimezone: true }),
    observacoes: text('observacoes'),
    status: driverStatusEnum('status').default('Ativo').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('drivers_cpf_idx').on(table.cpf),
    index('drivers_email_idx').on(table.email),
    index('drivers_status_idx').on(table.status),
  ]
)

export const driverAttachments = pgTable(
  'driver_attachments',
  {
    id: serial('id').primaryKey(),
    driverId: integer('driver_id')
      .notNull()
      .references(() => drivers.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('driver_attachments_driver_id_idx').on(table.driverId)]
)

export const implementStatusEnum = pgEnum('implement_status', ['Ativo', 'Inativo'])
export const implementIpvaStatusEnum = pgEnum('implement_ipva_status', [
  'Pago',
  'Pendente',
  'Isento',
  'Parcelado',
])
export const implementAnttStatusEnum = pgEnum('implement_antt_status', [
  'Pago',
  'Pendente',
  'Isento',
  'Parcelado',
])

export const implements_ = pgTable(
  'implements',
  {
    id: serial('id').primaryKey(),
    modelo: text('modelo').notNull(),
    montadora: text('montadora').notNull(),
    tipo: text('tipo').notNull(),
    placa: text('placa').unique(),
    chassi: text('chassi').notNull().unique(),
    renavam: text('renavam').unique(),
    ano: text('ano'),
    statusIpva: implementIpvaStatusEnum('status_ipva').notNull(),
    statusAntt: implementAnttStatusEnum('status_antt'),
    dataVencimentoIpva: timestamp('data_vencimento_ipva', { withTimezone: true }),
    dataVencimentoAntt: timestamp('data_vencimento_antt', { withTimezone: true }),
    veiculoId: integer('veiculo_id').references(() => vehicles.id, { onDelete: 'set null' }),
    observacoes: text('observacoes'),
    status: implementStatusEnum('status').default('Ativo').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('implements_chassi_idx').on(table.chassi),
    index('implements_placa_idx').on(table.placa),
    index('implements_veiculo_id_idx').on(table.veiculoId),
    index('implements_status_idx').on(table.status),
  ]
)

export const implementAttachments = pgTable(
  'implement_attachments',
  {
    id: serial('id').primaryKey(),
    implementId: integer('implement_id')
      .notNull()
      .references(() => implements_.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('implement_attachments_implement_id_idx').on(table.implementId)]
)

export const supplyStatusEnum = pgEnum('supply_status', ['Ativo', 'Inativo'])

export const supplies = pgTable(
  'supplies',
  {
    id: serial('id').primaryKey(),
    fornecedor: text('fornecedor').notNull(),
    dataHora: timestamp('data_hora', { withTimezone: true }).notNull(),
    placa: text('placa').notNull(),
    motorista: text('motorista').notNull(),
    km: text('km').notNull(),
    cliente: text('cliente'),
    costCenterId: text('cost_center_id'),
    anexos: text('anexos'),
    observacoes: text('observacoes'),
    status: supplyStatusEnum('status').default('Ativo').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('supplies_placa_idx').on(table.placa),
    index('supplies_data_hora_idx').on(table.dataHora),
    index('supplies_status_idx').on(table.status),
  ]
)

export const supplyAttachments = pgTable(
  'supply_attachments',
  {
    id: serial('id').primaryKey(),
    supplyId: integer('supply_id')
      .notNull()
      .references(() => supplies.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    originalFilename: text('original_filename').notNull(),
    filePath: text('file_path').notNull(),
    fileSize: integer('file_size'),
    contentType: text('content_type'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('supply_attachments_supply_id_idx').on(table.supplyId)]
)

export const driverSessions = pgTable(
  'driver_sessions',
  {
    id: serial('id').primaryKey(),
    token: text('token').notNull().unique(),
    driverId: integer('driver_id')
      .notNull()
      .references(() => drivers.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('driver_sessions_token_idx').on(table.token),
    index('driver_sessions_driver_id_idx').on(table.driverId),
    index('driver_sessions_expires_at_idx').on(table.expiresAt),
  ]
)
