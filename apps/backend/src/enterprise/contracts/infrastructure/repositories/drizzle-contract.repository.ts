import { and, count, desc, eq, gte, ilike, lte, or, sql } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { clients } from '@/shared/infra/database/schema/clients'
import { contracts } from '@/shared/infra/database/schema/contracts'
import type { DatabaseOrTransaction } from '@/shared/infra/database/with-transaction'
import type {
  Contract,
  ContractSimple,
  ContractSummary,
  ContractWithClient,
  ExpiringContract,
} from '../../domain/contract.entity'
import type {
  ContractRepository,
  CreateContractInput,
  ListContractsOptions,
  UpdateContractInput,
} from '../../domain/contract.repository'
import type { ContractId } from '../../domain/value-objects/contract-id'

/**
 * Shared SELECT columns for queries returning ContractWithClient.
 * Extracted to avoid duplication across findByIdWithClient, findAll, and getExpiringContracts.
 */
const CONTRACT_WITH_CLIENT_COLUMNS = {
  id: contracts.id,
  contractNumber: contracts.contractNumber,
  title: contracts.title,
  description: contracts.description,
  contractType: contracts.contractType,
  clientId: contracts.clientId,
  contractValue: contracts.contractValue,
  monthlyValue: contracts.monthlyValue,
  unitType: contracts.unitType,
  totalQuantity: contracts.totalQuantity,
  consumedQuantity: contracts.consumedQuantity,
  unitPrice: contracts.unitPrice,
  pricePerTon: contracts.pricePerTon,
  issRate: contracts.issRate,
  irRate: contracts.irRate,
  localColeta: contracts.localColeta,
  valorDisposicao: contracts.valorDisposicao,
  valorCobrado: contracts.valorCobrado,
  valorViagem: contracts.valorViagem,
  valorKmRodado: contracts.valorKmRodado,
  aliquota: contracts.aliquota,
  startDate: contracts.startDate,
  endDate: contracts.endDate,
  signingDate: contracts.signingDate,
  status: contracts.status,
  progressPercentage: contracts.progressPercentage,
  paymentTerms: contracts.paymentTerms,
  deliveryTerms: contracts.deliveryTerms,
  billingFrequency: contracts.billingFrequency,
  observations: contracts.observations,
  contractConditions: contracts.contractConditions,
  renewalTerms: contracts.renewalTerms,
  notificationCount: contracts.notificationCount,
  alertDaysBeforeExpiry: contracts.alertDaysBeforeExpiry,
  autoRenewal: contracts.autoRenewal,
  renewalPeriodMonths: contracts.renewalPeriodMonths,
  userId: contracts.userId,
  version: contracts.version,
  createdAt: contracts.createdAt,
  updatedAt: contracts.updatedAt,
  clientRazaoSocial: clients.razaoSocial,
  clientCnpj: clients.cnpj,
} as const

/** Type for the raw row returned from CONTRACT_WITH_CLIENT_COLUMNS select */
type ContractWithClientRow = {
  id: number
  contractNumber: string | null
  title: string
  description: string | null
  contractType: string | null
  clientId: number
  contractValue: string | null
  monthlyValue: string | null
  unitType: string | null
  totalQuantity: string | null
  consumedQuantity: string | null
  unitPrice: string | null
  pricePerTon: string | null
  issRate: string | null
  irRate: string | null
  localColeta: string | null
  valorDisposicao: string | null
  valorCobrado: string | null
  valorViagem: string | null
  valorKmRodado: string | null
  aliquota: string | null
  startDate: Date
  endDate: Date
  signingDate: Date | null
  status: 'Ativo' | 'Inativo' | 'Suspenso' | 'Encerrado' | 'Vencido'
  progressPercentage: number | null
  paymentTerms: string | null
  deliveryTerms: string | null
  billingFrequency: string | null
  observations: string | null
  contractConditions: string | null
  renewalTerms: string | null
  notificationCount: number | null
  alertDaysBeforeExpiry: number | null
  autoRenewal: boolean | null
  renewalPeriodMonths: number | null
  userId: string
  version: number
  createdAt: Date
  updatedAt: Date
  clientRazaoSocial: string | null
  clientCnpj: string | null
}

/**
 * Maps a raw database row with client columns to ContractWithClient entity.
 * Extracted to avoid duplication across multiple methods.
 * Uses destructuring to remove clientRazaoSocial and clientCnpj from the spread
 * so they don't appear as extra properties on the returned object.
 */
function mapToContractWithClient(row: ContractWithClientRow): ContractWithClient {
  const { clientRazaoSocial, clientCnpj, ...contractData } = row
  return {
    ...contractData,
    client:
      clientRazaoSocial !== undefined
        ? {
            id: row.clientId,
            razaoSocial: clientRazaoSocial,
            cnpj: clientCnpj,
          }
        : null,
  }
}

export class DrizzleContractRepository implements ContractRepository {
  constructor(private readonly db: Database) {}

  async findById(id: ContractId): Promise<Contract | null> {
    return this.doFindById(this.db, id)
  }

  async findByIdWithClient(id: ContractId): Promise<ContractWithClient | null> {
    const result = await this.db
      .select(CONTRACT_WITH_CLIENT_COLUMNS)
      .from(contracts)
      .leftJoin(clients, eq(contracts.clientId, clients.id))
      .where(eq(contracts.id, id))
      .limit(1)

    const row = result[0]
    if (!row) return null

    return mapToContractWithClient(row)
  }

  async findByContractNumber(contractNumber: string): Promise<Contract | null> {
    return this.doFindByContractNumber(this.db, contractNumber)
  }

  async findAll(options?: ListContractsOptions): Promise<ContractWithClient[]> {
    const conditions = []

    if (options?.search) {
      const searchPattern = `%${options.search}%`
      conditions.push(
        or(
          ilike(contracts.contractNumber, searchPattern),
          ilike(contracts.title, searchPattern),
          ilike(clients.razaoSocial, searchPattern)
        )
      )
    }

    if (options?.status) {
      conditions.push(eq(contracts.status, options.status))
    }

    if (options?.clientId) {
      conditions.push(eq(contracts.clientId, options.clientId))
    }

    let query = this.db
      .select(CONTRACT_WITH_CLIENT_COLUMNS)
      .from(contracts)
      .leftJoin(clients, eq(contracts.clientId, clients.id))

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query
    }

    // Always order by createdAt DESC for deterministic pagination
    query = query.orderBy(desc(contracts.createdAt)) as typeof query

    if (options?.limit) {
      query = query.limit(options.limit) as typeof query
    }

    if (options?.offset) {
      query = query.offset(options.offset) as typeof query
    }

    const rows = await query

    return rows.map(mapToContractWithClient)
  }

  async findAllSimple(): Promise<ContractSimple[]> {
    return this.db
      .select({
        id: contracts.id,
        contractNumber: contracts.contractNumber,
        title: contracts.title,
        clientId: contracts.clientId,
        status: contracts.status,
      })
      .from(contracts)
      .orderBy(contracts.title)
  }

  async count(options?: Omit<ListContractsOptions, 'limit' | 'offset'>): Promise<number> {
    const conditions = []

    if (options?.search) {
      const searchPattern = `%${options.search}%`
      // Must include clients.razaoSocial to match findAll behavior
      conditions.push(
        or(
          ilike(contracts.contractNumber, searchPattern),
          ilike(contracts.title, searchPattern),
          ilike(clients.razaoSocial, searchPattern)
        )
      )
    }

    if (options?.status) {
      conditions.push(eq(contracts.status, options.status))
    }

    if (options?.clientId) {
      conditions.push(eq(contracts.clientId, options.clientId))
    }

    // Must LEFT JOIN clients to match findAll behavior when searching by razaoSocial
    let query = this.db
      .select({ count: count() })
      .from(contracts)
      .leftJoin(clients, eq(contracts.clientId, clients.id))

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query
    }

    const result = await query
    return result[0]?.count ?? 0
  }

  async create(input: CreateContractInput): Promise<Contract> {
    return this.doCreate(this.db, input)
  }

  async update(id: ContractId, input: UpdateContractInput): Promise<Contract | null> {
    return this.doUpdate(this.db, id, input)
  }

  async delete(id: ContractId): Promise<boolean> {
    return this.doDelete(this.db, id)
  }

  async getSummary(): Promise<ContractSummary> {
    const result = await this.db
      .select({
        total: count(),
        active: sql<number>`SUM(CASE WHEN ${contracts.status} = 'Ativo' THEN 1 ELSE 0 END)::int`,
        inactive: sql<number>`SUM(CASE WHEN ${contracts.status} = 'Inativo' THEN 1 ELSE 0 END)::int`,
        suspended: sql<number>`SUM(CASE WHEN ${contracts.status} = 'Suspenso' THEN 1 ELSE 0 END)::int`,
        closed: sql<number>`SUM(CASE WHEN ${contracts.status} = 'Encerrado' THEN 1 ELSE 0 END)::int`,
        expired: sql<number>`SUM(CASE WHEN ${contracts.status} = 'Vencido' THEN 1 ELSE 0 END)::int`,
        totalValue: sql<number>`COALESCE(SUM(${contracts.contractValue}::numeric), 0)::numeric`,
        totalQuantity: sql<number>`COALESCE(SUM(${contracts.totalQuantity}::numeric), 0)::numeric`,
        consumedQuantity: sql<number>`COALESCE(SUM(${contracts.consumedQuantity}::numeric), 0)::numeric`,
      })
      .from(contracts)

    // Aggregate queries always return a single row, but handle edge case defensively
    const stats = result[0]
    if (!stats) {
      return {
        total: 0,
        active: 0,
        inactive: 0,
        suspended: 0,
        closed: 0,
        expired: 0,
        totalValue: 0,
        totalQuantity: 0,
        consumedQuantity: 0,
      }
    }

    return {
      total: stats.total ?? 0,
      active: stats.active ?? 0,
      inactive: stats.inactive ?? 0,
      suspended: stats.suspended ?? 0,
      closed: stats.closed ?? 0,
      expired: stats.expired ?? 0,
      totalValue: Number(stats.totalValue ?? 0),
      totalQuantity: Number(stats.totalQuantity ?? 0),
      consumedQuantity: Number(stats.consumedQuantity ?? 0),
    }
  }

  async getExpiringContracts(daysThreshold: number): Promise<ExpiringContract[]> {
    const now = new Date()
    const thresholdDate = new Date()
    thresholdDate.setDate(thresholdDate.getDate() + daysThreshold)

    const rows = await this.db
      .select(CONTRACT_WITH_CLIENT_COLUMNS)
      .from(contracts)
      .leftJoin(clients, eq(contracts.clientId, clients.id))
      .where(
        and(
          eq(contracts.status, 'Ativo'),
          gte(contracts.endDate, now),
          lte(contracts.endDate, thresholdDate)
        )
      )
      .orderBy(contracts.endDate)

    return rows.map((row): ExpiringContract => {
      const contractWithClient = mapToContractWithClient(row)
      const daysRemaining = Math.ceil(
        (row.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      )
      return {
        ...contractWithClient,
        daysRemaining,
      }
    })
  }

  async updateConsumedQuantity(id: ContractId, consumedQuantity: string): Promise<Contract | null> {
    return this.doUpdateConsumedQuantity(this.db, id, consumedQuantity)
  }

  async updateProgressPercentage(
    id: ContractId,
    progressPercentage: number
  ): Promise<Contract | null> {
    return this.doUpdateProgressPercentage(this.db, id, progressPercentage)
  }

  // Transaction methods
  async txFindById(ctx: TransactionContext, id: ContractId): Promise<Contract | null> {
    return this.doFindById(unwrapTransactionContext(ctx), id)
  }

  async txFindByContractNumber(
    ctx: TransactionContext,
    contractNumber: string
  ): Promise<Contract | null> {
    return this.doFindByContractNumber(unwrapTransactionContext(ctx), contractNumber)
  }

  async txCreate(ctx: TransactionContext, input: CreateContractInput): Promise<Contract> {
    return this.doCreate(unwrapTransactionContext(ctx), input)
  }

  async txUpdate(
    ctx: TransactionContext,
    id: ContractId,
    input: UpdateContractInput
  ): Promise<Contract | null> {
    return this.doUpdate(unwrapTransactionContext(ctx), id, input)
  }

  async txDelete(ctx: TransactionContext, id: ContractId): Promise<boolean> {
    return this.doDelete(unwrapTransactionContext(ctx), id)
  }

  async txUpdateConsumedQuantity(
    ctx: TransactionContext,
    id: ContractId,
    consumedQuantity: string
  ): Promise<Contract | null> {
    return this.doUpdateConsumedQuantity(unwrapTransactionContext(ctx), id, consumedQuantity)
  }

  async txUpdateProgressPercentage(
    ctx: TransactionContext,
    id: ContractId,
    progressPercentage: number
  ): Promise<Contract | null> {
    return this.doUpdateProgressPercentage(unwrapTransactionContext(ctx), id, progressPercentage)
  }

  // Private helper methods
  private async doFindById(dbOrTx: DatabaseOrTransaction, id: number): Promise<Contract | null> {
    const result = await dbOrTx.select().from(contracts).where(eq(contracts.id, id)).limit(1)
    return result[0] ?? null
  }

  private async doFindByContractNumber(
    dbOrTx: DatabaseOrTransaction,
    contractNumber: string
  ): Promise<Contract | null> {
    const result = await dbOrTx
      .select()
      .from(contracts)
      .where(eq(contracts.contractNumber, contractNumber))
      .limit(1)
    return result[0] ?? null
  }

  private async doCreate(
    dbOrTx: DatabaseOrTransaction,
    input: CreateContractInput
  ): Promise<Contract> {
    const result = await dbOrTx
      .insert(contracts)
      .values({
        contractNumber: input.contractNumber,
        title: input.title,
        description: input.description,
        contractType: input.contractType,
        clientId: input.clientId,
        contractValue: input.contractValue,
        monthlyValue: input.monthlyValue,
        unitType: input.unitType,
        totalQuantity: input.totalQuantity,
        unitPrice: input.unitPrice,
        pricePerTon: input.pricePerTon,
        issRate: input.issRate,
        irRate: input.irRate,
        localColeta: input.localColeta,
        valorDisposicao: input.valorDisposicao,
        valorCobrado: input.valorCobrado,
        valorViagem: input.valorViagem,
        valorKmRodado: input.valorKmRodado,
        aliquota: input.aliquota,
        startDate: input.startDate,
        endDate: input.endDate,
        signingDate: input.signingDate,
        status: input.status ?? 'Ativo',
        paymentTerms: input.paymentTerms,
        deliveryTerms: input.deliveryTerms,
        billingFrequency: input.billingFrequency,
        observations: input.observations,
        contractConditions: input.contractConditions,
        renewalTerms: input.renewalTerms,
        alertDaysBeforeExpiry: input.alertDaysBeforeExpiry,
        autoRenewal: input.autoRenewal,
        renewalPeriodMonths: input.renewalPeriodMonths,
        userId: input.userId,
      })
      .returning()

    const contract = result[0]
    if (!contract) {
      throw new EntityCreationFailedError(
        'Contract',
        'database insert did not return created record'
      )
    }
    return contract
  }

  private async doUpdate(
    dbOrTx: DatabaseOrTransaction,
    id: number,
    input: UpdateContractInput
  ): Promise<Contract | null> {
    const result = await dbOrTx.update(contracts).set(input).where(eq(contracts.id, id)).returning()
    return result[0] ?? null
  }

  private async doDelete(dbOrTx: DatabaseOrTransaction, id: number): Promise<boolean> {
    const result = await dbOrTx.delete(contracts).where(eq(contracts.id, id)).returning()
    return result.length > 0
  }

  private async doUpdateConsumedQuantity(
    dbOrTx: DatabaseOrTransaction,
    id: number,
    consumedQuantity: string
  ): Promise<Contract | null> {
    const result = await dbOrTx
      .update(contracts)
      .set({ consumedQuantity })
      .where(eq(contracts.id, id))
      .returning()
    return result[0] ?? null
  }

  private async doUpdateProgressPercentage(
    dbOrTx: DatabaseOrTransaction,
    id: number,
    progressPercentage: number
  ): Promise<Contract | null> {
    const result = await dbOrTx
      .update(contracts)
      .set({ progressPercentage })
      .where(eq(contracts.id, id))
      .returning()
    return result[0] ?? null
  }
}
