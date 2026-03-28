import { and, count, eq, ilike, or, sql } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { supplierContracts, suppliers } from '@/shared/infra/database/schema/suppliers'
import type { AccountsQueryPort } from '../../domain/accounts-query.port'
import type {
  Supplier,
  SupplierCategory,
  SupplierStats,
  SupplierTransaction,
} from '../../domain/supplier.entity'
import type {
  CreateSupplierInput,
  ListSuppliersOptions,
  SupplierRepository,
  UpdateSupplierInput,
} from '../../domain/supplier.repository'

type SupplierRow = typeof suppliers.$inferSelect

function pickDefined<T>(primary: T | undefined, legacy: T | undefined): T | undefined {
  return primary !== undefined ? primary : legacy
}

function mapRowToSupplier(row: SupplierRow): Supplier {
  return {
    id: row.id,
    personType: row.tipoPessoa,
    companyName: row.razaoSocial,
    tradeName: row.nomeFantasia,
    document: row.documento,
    stateRegistration: row.inscricaoEstadual,
    municipalRegistration: row.inscricaoMunicipal,
    address: row.endereco,
    addressNumber: row.numero,
    addressComplement: row.complemento,
    neighborhood: row.bairro,
    city: row.cidade,
    state: row.estado,
    postalCode: row.cep,
    email: row.email,
    phoneNumber: row.telefone,
    mobileNumber: row.celular,
    responsibleContact: row.contatoResponsavel,
    bankName: row.banco,
    bankBranch: row.agencia,
    bankAccount: row.conta,
    accountType: row.tipoConta,
    pixKey: row.pix,
    category: row.categoria,
    notes: row.observacoes,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function mapCreateInputToInsertValues(input: CreateSupplierInput) {
  return {
    tipoPessoa: pickDefined(input.personType, input.tipoPessoa),
    razaoSocial: pickDefined(input.companyName, input.razaoSocial),
    nomeFantasia: pickDefined(input.tradeName, input.nomeFantasia),
    documento: pickDefined(input.document, input.documento),
    inscricaoEstadual: pickDefined(input.stateRegistration, input.inscricaoEstadual),
    inscricaoMunicipal: pickDefined(input.municipalRegistration, input.inscricaoMunicipal),
    endereco: pickDefined(input.address, input.endereco),
    numero: pickDefined(input.addressNumber, input.numero),
    complemento: pickDefined(input.addressComplement, input.complemento),
    bairro: pickDefined(input.neighborhood, input.bairro),
    cidade: pickDefined(input.city, input.cidade),
    estado: pickDefined(input.state, input.estado),
    cep: pickDefined(input.postalCode, input.cep),
    email: input.email,
    telefone: pickDefined(input.phoneNumber, input.telefone),
    celular: pickDefined(input.mobileNumber, input.celular),
    contatoResponsavel: pickDefined(input.responsibleContact, input.contatoResponsavel),
    banco: pickDefined(input.bankName, input.banco),
    agencia: pickDefined(input.bankBranch, input.agencia),
    conta: pickDefined(input.bankAccount, input.conta),
    tipoConta: pickDefined(input.accountType, input.tipoConta),
    pix: pickDefined(input.pixKey, input.pix),
    categoria: pickDefined(input.category, input.categoria),
    observacoes: pickDefined(input.notes, input.observacoes),
    status: input.status ?? 'Ativo',
  } satisfies typeof suppliers.$inferInsert
}

function mapUpdateInputToSetValues(input: UpdateSupplierInput) {
  const values: Partial<typeof suppliers.$inferInsert> = {}

  if (input.personType !== undefined || input.tipoPessoa !== undefined) {
    values.tipoPessoa = pickDefined(input.personType, input.tipoPessoa) ?? null
  }
  if (input.companyName !== undefined || input.razaoSocial !== undefined) {
    values.razaoSocial = pickDefined(input.companyName, input.razaoSocial) ?? null
  }
  if (input.tradeName !== undefined || input.nomeFantasia !== undefined) {
    values.nomeFantasia = pickDefined(input.tradeName, input.nomeFantasia) ?? null
  }
  if (input.document !== undefined || input.documento !== undefined) {
    values.documento = pickDefined(input.document, input.documento) ?? null
  }
  if (input.stateRegistration !== undefined || input.inscricaoEstadual !== undefined) {
    values.inscricaoEstadual = pickDefined(input.stateRegistration, input.inscricaoEstadual) ?? null
  }
  if (input.municipalRegistration !== undefined || input.inscricaoMunicipal !== undefined) {
    values.inscricaoMunicipal =
      pickDefined(input.municipalRegistration, input.inscricaoMunicipal) ?? null
  }
  if (input.address !== undefined || input.endereco !== undefined) {
    values.endereco = pickDefined(input.address, input.endereco) ?? null
  }
  if (input.addressNumber !== undefined || input.numero !== undefined) {
    values.numero = pickDefined(input.addressNumber, input.numero) ?? null
  }
  if (input.addressComplement !== undefined || input.complemento !== undefined) {
    values.complemento = pickDefined(input.addressComplement, input.complemento) ?? null
  }
  if (input.neighborhood !== undefined || input.bairro !== undefined) {
    values.bairro = pickDefined(input.neighborhood, input.bairro) ?? null
  }
  if (input.city !== undefined || input.cidade !== undefined) {
    values.cidade = pickDefined(input.city, input.cidade) ?? null
  }
  if (input.state !== undefined || input.estado !== undefined) {
    values.estado = pickDefined(input.state, input.estado) ?? null
  }
  if (input.postalCode !== undefined || input.cep !== undefined) {
    values.cep = pickDefined(input.postalCode, input.cep) ?? null
  }
  if (input.email !== undefined) {
    values.email = input.email
  }
  if (input.phoneNumber !== undefined || input.telefone !== undefined) {
    values.telefone = pickDefined(input.phoneNumber, input.telefone) ?? null
  }
  if (input.mobileNumber !== undefined || input.celular !== undefined) {
    values.celular = pickDefined(input.mobileNumber, input.celular) ?? null
  }
  if (input.responsibleContact !== undefined || input.contatoResponsavel !== undefined) {
    values.contatoResponsavel =
      pickDefined(input.responsibleContact, input.contatoResponsavel) ?? null
  }
  if (input.bankName !== undefined || input.banco !== undefined) {
    values.banco = pickDefined(input.bankName, input.banco) ?? null
  }
  if (input.bankBranch !== undefined || input.agencia !== undefined) {
    values.agencia = pickDefined(input.bankBranch, input.agencia) ?? null
  }
  if (input.bankAccount !== undefined || input.conta !== undefined) {
    values.conta = pickDefined(input.bankAccount, input.conta) ?? null
  }
  if (input.accountType !== undefined || input.tipoConta !== undefined) {
    values.tipoConta = pickDefined(input.accountType, input.tipoConta) ?? null
  }
  if (input.pixKey !== undefined || input.pix !== undefined) {
    values.pix = pickDefined(input.pixKey, input.pix) ?? null
  }
  if (input.category !== undefined || input.categoria !== undefined) {
    values.categoria = pickDefined(input.category, input.categoria) ?? null
  }
  if (input.notes !== undefined || input.observacoes !== undefined) {
    values.observacoes = pickDefined(input.notes, input.observacoes) ?? null
  }
  if (input.status !== undefined) {
    values.status = input.status
  }

  return values
}

export class DrizzleSupplierRepository implements SupplierRepository {
  constructor(
    private readonly db: Database,
    private readonly accountsQuery: AccountsQueryPort
  ) {}

  async findById(id: number): Promise<Supplier | null> {
    const result = await this.db.select().from(suppliers).where(eq(suppliers.id, id)).limit(1)
    return result[0] ? mapRowToSupplier(result[0]) : null
  }

  async findByDocument(document: string): Promise<Supplier | null> {
    const result = await this.db
      .select()
      .from(suppliers)
      .where(eq(suppliers.documento, document))
      .limit(1)
    return result[0] ? mapRowToSupplier(result[0]) : null
  }

  async findAll(options?: ListSuppliersOptions): Promise<Supplier[]> {
    const conditions = []
    const category = options?.category ?? options?.categoria

    if (options?.search) {
      const searchPattern = `%${options.search}%`
      conditions.push(
        or(
          ilike(suppliers.razaoSocial, searchPattern),
          ilike(suppliers.nomeFantasia, searchPattern),
          ilike(suppliers.documento, searchPattern)
        )
      )
    }

    if (options?.status) {
      conditions.push(eq(suppliers.status, options.status))
    }

    if (category) {
      conditions.push(eq(suppliers.categoria, category))
    }

    let query = this.db.select().from(suppliers)

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query
    }

    if (options?.limit) {
      query = query.limit(options.limit) as typeof query
    }

    if (options?.offset) {
      query = query.offset(options.offset) as typeof query
    }

    const rows = await query
    return rows.map(mapRowToSupplier)
  }

  async count(options?: Omit<ListSuppliersOptions, 'limit' | 'offset'>): Promise<number> {
    const conditions = []
    const category = options?.category ?? options?.categoria

    if (options?.search) {
      const searchPattern = `%${options.search}%`
      conditions.push(
        or(
          ilike(suppliers.razaoSocial, searchPattern),
          ilike(suppliers.nomeFantasia, searchPattern),
          ilike(suppliers.documento, searchPattern)
        )
      )
    }

    if (options?.status) {
      conditions.push(eq(suppliers.status, options.status))
    }

    if (category) {
      conditions.push(eq(suppliers.categoria, category))
    }

    let query = this.db.select({ count: count() }).from(suppliers)

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query
    }

    const result = await query
    return result[0]?.count ?? 0
  }

  async create(input: CreateSupplierInput): Promise<Supplier> {
    const result = await this.db
      .insert(suppliers)
      .values(mapCreateInputToInsertValues(input))
      .returning()

    const supplier = result[0]
    if (!supplier) {
      throw new EntityCreationFailedError(
        'Supplier',
        'database insert did not return created record'
      )
    }
    return mapRowToSupplier(supplier)
  }

  async update(id: number, input: UpdateSupplierInput): Promise<Supplier | null> {
    const result = await this.db
      .update(suppliers)
      .set(mapUpdateInputToSetValues(input))
      .where(eq(suppliers.id, id))
      .returning()
    return result[0] ? mapRowToSupplier(result[0]) : null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.delete(suppliers).where(eq(suppliers.id, id)).returning()
    return result.length > 0
  }

  async softDelete(id: number): Promise<boolean> {
    const result = await this.db
      .update(suppliers)
      .set({ status: 'Inativo' })
      .where(eq(suppliers.id, id))
      .returning()
    return result.length > 0
  }

  async toggleActive(id: number): Promise<Supplier | null> {
    // Single query toggle using SQL CASE expression (optimized from 2 queries to 1)
    const result = await this.db
      .update(suppliers)
      .set({
        status: sql`CASE WHEN ${suppliers.status} = 'Ativo' THEN 'Inativo' ELSE 'Ativo' END`,
      })
      .where(eq(suppliers.id, id))
      .returning()

    return result[0] ? mapRowToSupplier(result[0]) : null
  }

  async getStats(id: number): Promise<SupplierStats | null> {
    const supplier = await this.findById(id)
    if (!supplier) return null

    const contractStats = await this.db
      .select({
        totalContracts: count(),
        activeContracts: sql<number>`SUM(CASE WHEN ${supplierContracts.status} = 'Ativo' THEN 1 ELSE 0 END)::int`,
      })
      .from(supplierContracts)
      .where(eq(supplierContracts.supplierId, id))

    // Query Finance BC data via AccountsQueryPort to keep BC boundaries explicit.
    const accountStats = await this.accountsQuery.getStatsBySupplierNames(
      supplier.companyName,
      supplier.tradeName
    )

    const contracts = contractStats[0]

    return {
      supplierId: id,
      totalContracts: contracts?.totalContracts ?? 0,
      activeContracts: Number(contracts?.activeContracts ?? 0),
      totalAccounts: accountStats.totalAccounts,
      pendingAccounts: accountStats.pendingAccounts,
      paidAccounts: accountStats.paidAccounts,
      totalValue: accountStats.totalValue,
      paidValue: accountStats.paidValue,
    }
  }

  async getCategories(): Promise<SupplierCategory[]> {
    const result = await this.db
      .select({
        name: suppliers.categoria,
        count: count(),
      })
      .from(suppliers)
      .where(sql`${suppliers.categoria} IS NOT NULL AND ${suppliers.categoria} != ''`)
      .groupBy(suppliers.categoria)
      .orderBy(suppliers.categoria)

    return result
      .filter((r) => r.name !== null)
      .map((r) => ({
        name: r.name!,
        count: r.count,
      }))
  }

  async getTransactions(id: number): Promise<SupplierTransaction[]> {
    const supplier = await this.findById(id)
    if (!supplier) return []

    // Query Finance BC data via AccountsQueryPort to keep BC boundaries explicit.
    return this.accountsQuery.getTransactionsBySupplierNames(
      supplier.companyName,
      supplier.tradeName
    )
  }

  async txFindById(ctx: TransactionContext, id: number): Promise<Supplier | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(suppliers).where(eq(suppliers.id, id)).limit(1)
    return result[0] ? mapRowToSupplier(result[0]) : null
  }

  async txFindByDocument(ctx: TransactionContext, document: string): Promise<Supplier | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .select()
      .from(suppliers)
      .where(eq(suppliers.documento, document))
      .limit(1)
    return result[0] ? mapRowToSupplier(result[0]) : null
  }

  async txCreate(ctx: TransactionContext, input: CreateSupplierInput): Promise<Supplier> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .insert(suppliers)
      .values(mapCreateInputToInsertValues(input))
      .returning()

    const supplier = result[0]
    if (!supplier) {
      throw new EntityCreationFailedError(
        'Supplier',
        'database insert did not return created record'
      )
    }
    return mapRowToSupplier(supplier)
  }

  async txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateSupplierInput
  ): Promise<Supplier | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .update(suppliers)
      .set(mapUpdateInputToSetValues(input))
      .where(eq(suppliers.id, id))
      .returning()
    return result[0] ? mapRowToSupplier(result[0]) : null
  }
}
