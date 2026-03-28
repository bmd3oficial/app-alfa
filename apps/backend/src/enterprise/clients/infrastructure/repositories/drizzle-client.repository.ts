import { and, count, eq, ilike, or, sql } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { clients } from '@/shared/infra/database/schema/clients'
import { contracts } from '@/shared/infra/database/schema/contracts'
import type { Client, ClientContract, ClientStats } from '../../domain/client.entity'
import type {
  ClientRepository,
  CreateClientInput,
  ListClientsOptions,
  UpdateClientInput,
} from '../../domain/client.repository'

type ClientRow = typeof clients.$inferSelect

function mapRowToClient(row: ClientRow): Client {
  return {
    id: row.id,
    companyName: row.razaoSocial,
    taxId: row.cnpj,
    stateRegistration: row.inscricaoEstadual,
    address: row.endereco,
    addressNumber: row.numero,
    neighborhood: row.bairro,
    city: row.cidade,
    state: row.estado,
    postalCode: row.cep,
    email: row.email,
    phoneNumber: row.telefone,
    notes: row.observacoes,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function mapCreateInputToInsertValues(input: CreateClientInput) {
  return {
    razaoSocial: input.companyName ?? input.razaoSocial,
    cnpj: input.taxId ?? input.cnpj,
    inscricaoEstadual: input.stateRegistration ?? input.inscricaoEstadual,
    endereco: input.address ?? input.endereco,
    numero: input.addressNumber ?? input.numero,
    bairro: input.neighborhood ?? input.bairro,
    cidade: input.city ?? input.cidade,
    estado: input.state ?? input.estado,
    cep: input.postalCode ?? input.cep,
    email: input.email,
    telefone: input.phoneNumber ?? input.telefone,
    observacoes: input.notes ?? input.observacoes,
    status: input.status ?? 'Ativo',
  } satisfies typeof clients.$inferInsert
}

function mapUpdateInputToSetValues(input: UpdateClientInput) {
  const values: Partial<typeof clients.$inferInsert> = {}

  if (input.companyName !== undefined || input.razaoSocial !== undefined) {
    values.razaoSocial = input.companyName ?? input.razaoSocial ?? null
  }
  if (input.taxId !== undefined || input.cnpj !== undefined) {
    values.cnpj = input.taxId ?? input.cnpj ?? null
  }
  if (input.stateRegistration !== undefined || input.inscricaoEstadual !== undefined) {
    values.inscricaoEstadual = input.stateRegistration ?? input.inscricaoEstadual ?? null
  }
  if (input.address !== undefined || input.endereco !== undefined) {
    values.endereco = input.address ?? input.endereco ?? null
  }
  if (input.addressNumber !== undefined || input.numero !== undefined) {
    values.numero = input.addressNumber ?? input.numero ?? null
  }
  if (input.neighborhood !== undefined || input.bairro !== undefined) {
    values.bairro = input.neighborhood ?? input.bairro ?? null
  }
  if (input.city !== undefined || input.cidade !== undefined) {
    values.cidade = input.city ?? input.cidade ?? null
  }
  if (input.state !== undefined || input.estado !== undefined) {
    values.estado = input.state ?? input.estado ?? null
  }
  if (input.postalCode !== undefined || input.cep !== undefined) {
    values.cep = input.postalCode ?? input.cep ?? null
  }
  if (input.email !== undefined) {
    values.email = input.email
  }
  if (input.phoneNumber !== undefined || input.telefone !== undefined) {
    values.telefone = input.phoneNumber ?? input.telefone ?? null
  }
  if (input.notes !== undefined || input.observacoes !== undefined) {
    values.observacoes = input.notes ?? input.observacoes ?? null
  }
  if (input.status !== undefined) {
    values.status = input.status
  }

  return values
}

export class DrizzleClientRepository implements ClientRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<Client | null> {
    const result = await this.db.select().from(clients).where(eq(clients.id, id)).limit(1)
    return result[0] ? mapRowToClient(result[0]) : null
  }

  async findByTaxId(taxId: string): Promise<Client | null> {
    const result = await this.db.select().from(clients).where(eq(clients.cnpj, taxId)).limit(1)
    return result[0] ? mapRowToClient(result[0]) : null
  }

  async findByCnpj(cnpj: string): Promise<Client | null> {
    return this.findByTaxId(cnpj)
  }

  async findAll(options?: ListClientsOptions): Promise<Client[]> {
    const conditions = []

    if (options?.search) {
      const searchPattern = `%${options.search}%`
      conditions.push(
        or(ilike(clients.razaoSocial, searchPattern), ilike(clients.cnpj, searchPattern))
      )
    }

    if (options?.status) {
      conditions.push(eq(clients.status, options.status))
    }

    let query = this.db.select().from(clients)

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
    return rows.map(mapRowToClient)
  }

  async count(options?: Omit<ListClientsOptions, 'limit' | 'offset'>): Promise<number> {
    const conditions = []

    if (options?.search) {
      const searchPattern = `%${options.search}%`
      conditions.push(
        or(ilike(clients.razaoSocial, searchPattern), ilike(clients.cnpj, searchPattern))
      )
    }

    if (options?.status) {
      conditions.push(eq(clients.status, options.status))
    }

    let query = this.db.select({ count: count() }).from(clients)

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query
    }

    const result = await query
    return result[0]?.count ?? 0
  }

  async create(input: CreateClientInput): Promise<Client> {
    const result = await this.db
      .insert(clients)
      .values(mapCreateInputToInsertValues(input))
      .returning()

    const client = result[0]
    if (!client) {
      throw new EntityCreationFailedError('Client', 'database insert did not return created record')
    }

    return mapRowToClient(client)
  }

  async update(id: number, input: UpdateClientInput): Promise<Client | null> {
    const result = await this.db
      .update(clients)
      .set(mapUpdateInputToSetValues(input))
      .where(eq(clients.id, id))
      .returning()

    return result[0] ? mapRowToClient(result[0]) : null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.delete(clients).where(eq(clients.id, id)).returning()
    return result.length > 0
  }

  async softDelete(id: number): Promise<boolean> {
    const result = await this.db
      .update(clients)
      .set({ status: 'Inativo' })
      .where(eq(clients.id, id))
      .returning()

    return result.length > 0
  }

  async getStats(id: number): Promise<ClientStats | null> {
    // LEFT JOIN keeps the client row even when there are no contracts, so stats resolve to zeros.
    const result = await this.db
      .select({
        clientId: clients.id,
        totalContracts: sql<number>`COUNT(${contracts.id})::int`,
        activeContracts: sql<number>`SUM(CASE WHEN ${contracts.status} = 'Ativo' THEN 1 ELSE 0 END)::int`,
        totalQuantity: sql<number>`COALESCE(SUM(${contracts.totalQuantity}), 0)::numeric`,
        consumedQuantity: sql<number>`COALESCE(SUM(${contracts.consumedQuantity}), 0)::numeric`,
      })
      .from(clients)
      .leftJoin(contracts, eq(clients.id, contracts.clientId))
      .where(eq(clients.id, id))
      .groupBy(clients.id)

    const stats = result[0]
    if (!stats) return null

    return {
      clientId: id,
      totalContracts: stats.totalContracts ?? 0,
      activeContracts: Number(stats.activeContracts ?? 0),
      totalQuantity: Number(stats.totalQuantity ?? 0),
      consumedQuantity: Number(stats.consumedQuantity ?? 0),
      remainingQuantity: Number(stats.totalQuantity ?? 0) - Number(stats.consumedQuantity ?? 0),
    }
  }

  async getContracts(id: number): Promise<ClientContract[]> {
    const result = await this.db
      .select({
        id: contracts.id,
        contractNumber: contracts.contractNumber,
        title: contracts.title,
        description: contracts.description,
        contractType: contracts.contractType,
        status: contracts.status,
        startDate: contracts.startDate,
        endDate: contracts.endDate,
        totalQuantity: contracts.totalQuantity,
        consumedQuantity: contracts.consumedQuantity,
        unitType: contracts.unitType,
        createdAt: contracts.createdAt,
      })
      .from(contracts)
      .where(eq(contracts.clientId, id))
      .orderBy(contracts.startDate)

    return result as ClientContract[]
  }

  async txFindById(ctx: TransactionContext, id: number): Promise<Client | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(clients).where(eq(clients.id, id)).limit(1)
    return result[0] ? mapRowToClient(result[0]) : null
  }

  async txFindByTaxId(ctx: TransactionContext, taxId: string): Promise<Client | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(clients).where(eq(clients.cnpj, taxId)).limit(1)
    return result[0] ? mapRowToClient(result[0]) : null
  }

  async txFindByCnpj(ctx: TransactionContext, cnpj: string): Promise<Client | null> {
    return this.txFindByTaxId(ctx, cnpj)
  }

  async txCreate(ctx: TransactionContext, input: CreateClientInput): Promise<Client> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.insert(clients).values(mapCreateInputToInsertValues(input)).returning()

    const client = result[0]
    if (!client) {
      throw new EntityCreationFailedError('Client', 'database insert did not return created record')
    }

    return mapRowToClient(client)
  }

  async txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateClientInput
  ): Promise<Client | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .update(clients)
      .set(mapUpdateInputToSetValues(input))
      .where(eq(clients.id, id))
      .returning()

    return result[0] ? mapRowToClient(result[0]) : null
  }

  async txSoftDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .update(clients)
      .set({ status: 'Inativo' })
      .where(eq(clients.id, id))
      .returning()

    return result.length > 0
  }
}
