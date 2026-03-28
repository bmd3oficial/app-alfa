import { and, count, eq, ilike, or } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { operations } from '@/shared/infra/database/schema/operations'
import type { DatabaseOrTransaction } from '@/shared/infra/database/with-transaction'
import type { Operation, OperationStatus } from '../../domain/operation.entity'
import type {
  CreateOperationInput,
  ListOperationsOptions,
  OperationRepository,
  UpdateOperationInput,
} from '../../domain/operation.repository'

type OperationRow = typeof operations.$inferSelect

function mapRowToOperation(row: OperationRow): Operation {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status as OperationStatus,
    plannedDate: row.plannedDate,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    cancelledAt: row.cancelledAt,
    driverId: row.driverId,
    vehicleId: row.vehicleId,
    clientId: row.clientId,
    contractId: row.contractId,
    route: row.route,
    origin: row.origin,
    destination: row.destination,
    notes: row.notes,
    cancellationReason: row.cancellationReason,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function mapCreateInputToInsertValues(input: CreateOperationInput) {
  return {
    title: input.title,
    description: input.description ?? null,
    plannedDate: input.plannedDate,
    driverId: input.driverId ?? null,
    vehicleId: input.vehicleId ?? null,
    clientId: input.clientId ?? null,
    contractId: input.contractId ?? null,
    route: input.route ?? null,
    origin: input.origin ?? null,
    destination: input.destination ?? null,
    notes: input.notes ?? null,
  } satisfies Omit<typeof operations.$inferInsert, 'id' | 'status' | 'createdAt' | 'updatedAt'>
}

function buildFilterConditions(options?: Omit<ListOperationsOptions, 'limit' | 'offset'>) {
  const conditions = []

  if (options?.status) {
    conditions.push(eq(operations.status, options.status))
  }
  if (options?.driverId) {
    conditions.push(eq(operations.driverId, options.driverId))
  }
  if (options?.vehicleId) {
    conditions.push(eq(operations.vehicleId, options.vehicleId))
  }
  if (options?.clientId) {
    conditions.push(eq(operations.clientId, options.clientId))
  }
  if (options?.contractId) {
    conditions.push(eq(operations.contractId, options.contractId))
  }
  if (options?.search) {
    const searchPattern = `%${options.search}%`
    conditions.push(
      or(
        ilike(operations.title, searchPattern),
        ilike(operations.description, searchPattern),
        ilike(operations.route, searchPattern),
        ilike(operations.origin, searchPattern),
        ilike(operations.destination, searchPattern)
      )
    )
  }

  return conditions.length > 0 ? and(...conditions) : undefined
}

export class DrizzleOperationRepository implements OperationRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<Operation | null> {
    const result = await this.db.select().from(operations).where(eq(operations.id, id)).limit(1)
    return result[0] ? mapRowToOperation(result[0]) : null
  }

  async findAll(options?: ListOperationsOptions): Promise<Operation[]> {
    const where = buildFilterConditions(options)
    let query = this.db.select().from(operations)

    if (where) {
      query = query.where(where) as typeof query
    }

    const limit = options?.limit ?? 50
    const offset = options?.offset ?? 0

    const result = await query.limit(limit).offset(offset).orderBy(operations.plannedDate)
    return result.map(mapRowToOperation)
  }

  async count(options?: Omit<ListOperationsOptions, 'limit' | 'offset'>): Promise<number> {
    const where = buildFilterConditions(options)
    let query = this.db.select({ count: count() }).from(operations)

    if (where) {
      query = query.where(where) as typeof query
    }

    const result = await query
    return result[0]?.count ?? 0
  }

  async create(input: CreateOperationInput): Promise<Operation> {
    const result = await this.db
      .insert(operations)
      .values(mapCreateInputToInsertValues(input))
      .returning()

    if (!result[0]) {
      throw new EntityCreationFailedError('Operation')
    }

    return mapRowToOperation(result[0])
  }

  async update(id: number, input: UpdateOperationInput): Promise<Operation | null> {
    const values = buildUpdateValues(input)
    if (Object.keys(values).length === 0) {
      return this.findById(id)
    }

    const result = await this.db
      .update(operations)
      .set(values)
      .where(eq(operations.id, id))
      .returning()

    return result[0] ? mapRowToOperation(result[0]) : null
  }

  async updateStatus(
    id: number,
    status: OperationStatus,
    extra?: {
      startedAt?: Date
      completedAt?: Date
      cancelledAt?: Date
      cancellationReason?: string | null
    }
  ): Promise<Operation | null> {
    const values: Partial<typeof operations.$inferInsert> = { status }

    if (extra?.startedAt) values.startedAt = extra.startedAt
    if (extra?.completedAt) values.completedAt = extra.completedAt
    if (extra?.cancelledAt) values.cancelledAt = extra.cancelledAt
    if (extra?.cancellationReason !== undefined)
      values.cancellationReason = extra.cancellationReason

    const result = await this.db
      .update(operations)
      .set(values)
      .where(eq(operations.id, id))
      .returning()

    return result[0] ? mapRowToOperation(result[0]) : null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.delete(operations).where(eq(operations.id, id)).returning()
    return result.length > 0
  }

  // --- Transactional variants ---

  async txFindById(ctx: TransactionContext, id: number): Promise<Operation | null> {
    const tx = unwrapTransactionContext(ctx) as DatabaseOrTransaction
    const result = await tx.select().from(operations).where(eq(operations.id, id)).limit(1)
    return result[0] ? mapRowToOperation(result[0]) : null
  }

  async txCreate(ctx: TransactionContext, input: CreateOperationInput): Promise<Operation> {
    const tx = unwrapTransactionContext(ctx) as DatabaseOrTransaction
    const result = await tx
      .insert(operations)
      .values(mapCreateInputToInsertValues(input))
      .returning()

    if (!result[0]) {
      throw new EntityCreationFailedError('Operation')
    }

    return mapRowToOperation(result[0])
  }

  async txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateOperationInput
  ): Promise<Operation | null> {
    const tx = unwrapTransactionContext(ctx) as DatabaseOrTransaction
    const values = buildUpdateValues(input)
    if (Object.keys(values).length === 0) {
      return this.txFindById(ctx, id)
    }

    const result = await tx.update(operations).set(values).where(eq(operations.id, id)).returning()

    return result[0] ? mapRowToOperation(result[0]) : null
  }

  async txUpdateStatus(
    ctx: TransactionContext,
    id: number,
    status: OperationStatus,
    extra?: {
      startedAt?: Date
      completedAt?: Date
      cancelledAt?: Date
      cancellationReason?: string | null
    }
  ): Promise<Operation | null> {
    const tx = unwrapTransactionContext(ctx) as DatabaseOrTransaction
    const values: Partial<typeof operations.$inferInsert> = { status }

    if (extra?.startedAt) values.startedAt = extra.startedAt
    if (extra?.completedAt) values.completedAt = extra.completedAt
    if (extra?.cancelledAt) values.cancelledAt = extra.cancelledAt
    if (extra?.cancellationReason !== undefined)
      values.cancellationReason = extra.cancellationReason

    const result = await tx.update(operations).set(values).where(eq(operations.id, id)).returning()

    return result[0] ? mapRowToOperation(result[0]) : null
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx) as DatabaseOrTransaction
    const result = await tx.delete(operations).where(eq(operations.id, id)).returning()
    return result.length > 0
  }
}

function buildUpdateValues(input: UpdateOperationInput): Partial<typeof operations.$inferInsert> {
  const values: Partial<typeof operations.$inferInsert> = {}

  if (input.title !== undefined) values.title = input.title
  if (input.description !== undefined) values.description = input.description
  if (input.plannedDate !== undefined) values.plannedDate = input.plannedDate
  if (input.driverId !== undefined) values.driverId = input.driverId
  if (input.vehicleId !== undefined) values.vehicleId = input.vehicleId
  if (input.clientId !== undefined) values.clientId = input.clientId
  if (input.contractId !== undefined) values.contractId = input.contractId
  if (input.route !== undefined) values.route = input.route
  if (input.origin !== undefined) values.origin = input.origin
  if (input.destination !== undefined) values.destination = input.destination
  if (input.notes !== undefined) values.notes = input.notes

  return values
}
