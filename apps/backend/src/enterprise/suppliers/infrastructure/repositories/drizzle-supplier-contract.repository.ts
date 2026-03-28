import { and, count, desc, eq } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { supplierContracts } from '@/shared/infra/database/schema/suppliers'
import type {
  CreateSupplierContractInput,
  ListSupplierContractsOptions,
  ListSupplierContractsResult,
  SupplierContract,
  SupplierContractStatus,
  UpdateSupplierContractInput,
} from '../../domain/supplier-contract.entity'
import type { SupplierContractRepository } from '../../domain/supplier-contract.repository'

/**
 * Drizzle ORM implementation of SupplierContractRepository
 */
export class DrizzleSupplierContractRepository implements SupplierContractRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<SupplierContract | null> {
    const result = await this.db
      .select()
      .from(supplierContracts)
      .where(eq(supplierContracts.id, id))
      .limit(1)

    return result[0] ? this.mapToEntity(result[0]) : null
  }

  async findBySupplier(
    supplierId: number,
    options?: Omit<ListSupplierContractsOptions, 'supplierId'>
  ): Promise<ListSupplierContractsResult> {
    return this.findAll({ ...options, supplierId })
  }

  async findAll(options?: ListSupplierContractsOptions): Promise<ListSupplierContractsResult> {
    const conditions = this.buildConditions(options)

    const [contracts, totalResult] = await Promise.all([
      this.db
        .select()
        .from(supplierContracts)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(supplierContracts.createdAt))
        .limit(options?.limit ?? 50)
        .offset(options?.offset ?? 0),
      this.db
        .select({ count: count() })
        .from(supplierContracts)
        .where(conditions.length > 0 ? and(...conditions) : undefined),
    ])

    return {
      contracts: contracts.map(this.mapToEntity),
      total: totalResult[0]?.count ?? 0,
    }
  }

  async count(options?: Omit<ListSupplierContractsOptions, 'limit' | 'offset'>): Promise<number> {
    const conditions = this.buildConditions(options)

    const result = await this.db
      .select({ count: count() })
      .from(supplierContracts)
      .where(conditions.length > 0 ? and(...conditions) : undefined)

    return result[0]?.count ?? 0
  }

  async create(input: CreateSupplierContractInput): Promise<SupplierContract> {
    const result = await this.db
      .insert(supplierContracts)
      .values({
        supplierId: input.supplierId,
        contractNumber: input.contractNumber ?? null,
        title: input.title,
        description: input.description ?? null,
        contractType: input.contractType ?? null,
        contractValue: input.contractValue ?? null,
        monthlyValue: input.monthlyValue ?? null,
        unitType: input.unitType ?? null,
        totalQuantity: input.totalQuantity ?? null,
        consumedQuantity: '0',
        startDate: input.startDate,
        endDate: input.endDate,
        status: input.status ?? 'Ativo',
        progressPercentage: 0,
        paymentTerms: input.paymentTerms ?? null,
        deliveryTerms: input.deliveryTerms ?? null,
        observations: input.observations ?? null,
        notificationCount: 0,
      })
      .returning()

    return this.mapToEntity(result[0]!)
  }

  async update(id: number, input: UpdateSupplierContractInput): Promise<SupplierContract | null> {
    const updateData: Record<string, unknown> = {}

    if (input.contractNumber !== undefined) updateData.contractNumber = input.contractNumber
    if (input.title !== undefined) updateData.title = input.title
    if (input.description !== undefined) updateData.description = input.description
    if (input.contractType !== undefined) updateData.contractType = input.contractType
    if (input.contractValue !== undefined) updateData.contractValue = input.contractValue
    if (input.monthlyValue !== undefined) updateData.monthlyValue = input.monthlyValue
    if (input.unitType !== undefined) updateData.unitType = input.unitType
    if (input.totalQuantity !== undefined) updateData.totalQuantity = input.totalQuantity
    if (input.consumedQuantity !== undefined) updateData.consumedQuantity = input.consumedQuantity
    if (input.startDate !== undefined) updateData.startDate = input.startDate
    if (input.endDate !== undefined) updateData.endDate = input.endDate
    if (input.status !== undefined) updateData.status = input.status
    if (input.progressPercentage !== undefined)
      updateData.progressPercentage = input.progressPercentage
    if (input.paymentTerms !== undefined) updateData.paymentTerms = input.paymentTerms
    if (input.deliveryTerms !== undefined) updateData.deliveryTerms = input.deliveryTerms
    if (input.observations !== undefined) updateData.observations = input.observations

    if (Object.keys(updateData).length === 0) {
      return this.findById(id)
    }

    const result = await this.db
      .update(supplierContracts)
      .set(updateData)
      .where(eq(supplierContracts.id, id))
      .returning()

    return result[0] ? this.mapToEntity(result[0]) : null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db
      .delete(supplierContracts)
      .where(eq(supplierContracts.id, id))
      .returning({ id: supplierContracts.id })

    return result.length > 0
  }

  async txFindById(ctx: TransactionContext, id: number): Promise<SupplierContract | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .select()
      .from(supplierContracts)
      .where(eq(supplierContracts.id, id))
      .limit(1)

    return result[0] ? this.mapToEntity(result[0]) : null
  }

  async txCreate(
    ctx: TransactionContext,
    input: CreateSupplierContractInput
  ): Promise<SupplierContract> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .insert(supplierContracts)
      .values({
        supplierId: input.supplierId,
        contractNumber: input.contractNumber ?? null,
        title: input.title,
        description: input.description ?? null,
        contractType: input.contractType ?? null,
        contractValue: input.contractValue ?? null,
        monthlyValue: input.monthlyValue ?? null,
        unitType: input.unitType ?? null,
        totalQuantity: input.totalQuantity ?? null,
        consumedQuantity: '0',
        startDate: input.startDate,
        endDate: input.endDate,
        status: input.status ?? 'Ativo',
        progressPercentage: 0,
        paymentTerms: input.paymentTerms ?? null,
        deliveryTerms: input.deliveryTerms ?? null,
        observations: input.observations ?? null,
        notificationCount: 0,
      })
      .returning()

    return this.mapToEntity(result[0]!)
  }

  async txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateSupplierContractInput
  ): Promise<SupplierContract | null> {
    const tx = unwrapTransactionContext(ctx)
    const updateData: Record<string, unknown> = {}

    if (input.contractNumber !== undefined) updateData.contractNumber = input.contractNumber
    if (input.title !== undefined) updateData.title = input.title
    if (input.description !== undefined) updateData.description = input.description
    if (input.contractType !== undefined) updateData.contractType = input.contractType
    if (input.contractValue !== undefined) updateData.contractValue = input.contractValue
    if (input.monthlyValue !== undefined) updateData.monthlyValue = input.monthlyValue
    if (input.unitType !== undefined) updateData.unitType = input.unitType
    if (input.totalQuantity !== undefined) updateData.totalQuantity = input.totalQuantity
    if (input.consumedQuantity !== undefined) updateData.consumedQuantity = input.consumedQuantity
    if (input.startDate !== undefined) updateData.startDate = input.startDate
    if (input.endDate !== undefined) updateData.endDate = input.endDate
    if (input.status !== undefined) updateData.status = input.status
    if (input.progressPercentage !== undefined)
      updateData.progressPercentage = input.progressPercentage
    if (input.paymentTerms !== undefined) updateData.paymentTerms = input.paymentTerms
    if (input.deliveryTerms !== undefined) updateData.deliveryTerms = input.deliveryTerms
    if (input.observations !== undefined) updateData.observations = input.observations

    if (Object.keys(updateData).length === 0) {
      return this.txFindById(ctx, id)
    }

    const result = await tx
      .update(supplierContracts)
      .set(updateData)
      .where(eq(supplierContracts.id, id))
      .returning()

    return result[0] ? this.mapToEntity(result[0]) : null
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .delete(supplierContracts)
      .where(eq(supplierContracts.id, id))
      .returning({ id: supplierContracts.id })

    return result.length > 0
  }

  /**
   * Build query conditions from options
   */
  private buildConditions(options?: Omit<ListSupplierContractsOptions, 'limit' | 'offset'>) {
    const conditions = []

    if (options?.supplierId) {
      conditions.push(eq(supplierContracts.supplierId, options.supplierId))
    }

    if (options?.status) {
      conditions.push(eq(supplierContracts.status, options.status))
    }

    return conditions
  }

  /**
   * Map database row to domain entity
   */
  private mapToEntity(row: typeof supplierContracts.$inferSelect): SupplierContract {
    return {
      id: row.id,
      supplierId: row.supplierId,
      contractNumber: row.contractNumber,
      title: row.title,
      description: row.description,
      contractType: row.contractType,
      contractValue: row.contractValue,
      monthlyValue: row.monthlyValue,
      unitType: row.unitType,
      totalQuantity: row.totalQuantity,
      consumedQuantity: row.consumedQuantity,
      startDate: row.startDate,
      endDate: row.endDate,
      status: row.status as SupplierContractStatus,
      progressPercentage: row.progressPercentage,
      paymentTerms: row.paymentTerms,
      deliveryTerms: row.deliveryTerms,
      observations: row.observations,
      notificationCount: row.notificationCount,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}
