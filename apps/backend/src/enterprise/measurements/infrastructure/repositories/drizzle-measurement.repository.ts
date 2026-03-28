import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNotNull,
  lte,
  or,
  type SQL,
} from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { contracts } from '@/shared/infra/database/schema/contracts'
import { measurementAttachments, measurements } from '@/shared/infra/database/schema/measurements'
import type {
  Measurement,
  MeasurementAttachment,
  MeasurementContract,
  MeasurementWithRelations,
} from '../../domain/measurement.entity'
import type {
  CreateMeasurementInput,
  ListMeasurementsOptions,
  MeasurementQueryOptions,
  MeasurementRepository,
  UniqueDriver,
  UniqueValue,
  UpdateMeasurementInput,
} from '../../domain/measurement.repository'

/**
 * Default limit for list queries to prevent memory overflow.
 */
const DEFAULT_LIMIT = 100

/**
 * Maximum allowed limit for list queries.
 */
const MAX_LIMIT = 100

/**
 * Type alias for database or transaction executor.
 */
type DbExecutor = Database | ReturnType<typeof unwrapTransactionContext>

/**
 * Drizzle ORM implementation of MeasurementRepository.
 */
export class DrizzleMeasurementRepository implements MeasurementRepository {
  constructor(private readonly db: Database) {}

  /**
   * Clamps the limit to a safe range.
   */
  private clampLimit(limit?: number): number {
    return Math.min(limit ?? DEFAULT_LIMIT, MAX_LIMIT)
  }

  /**
   * Builds filter conditions for list queries.
   * Extracted to avoid duplication between findAllWithFilters and count.
   */
  private buildFilterConditions(
    options?: Omit<ListMeasurementsOptions, 'limit' | 'offset'>
  ): SQL[] {
    const conditions: SQL[] = []

    if (options?.status) {
      conditions.push(eq(measurements.status, options.status))
    }

    if (options?.client) {
      conditions.push(ilike(measurements.client, `%${options.client}%`))
    }

    if (options?.driver) {
      conditions.push(ilike(measurements.driver, `%${options.driver}%`))
    }

    if (options?.search) {
      const searchPattern = `%${options.search}%`
      conditions.push(
        or(
          ilike(measurements.ticket, searchPattern),
          ilike(measurements.client, searchPattern),
          ilike(measurements.driver, searchPattern)
        )!
      )
    }

    if (options?.contractDateFrom) {
      conditions.push(gte(measurements.contractDate, options.contractDateFrom))
    }

    if (options?.contractDateTo) {
      conditions.push(lte(measurements.contractDate, options.contractDateTo))
    }

    return conditions
  }

  /**
   * Internal helper to load measurement with relations.
   * Used by both findByIdWithRelations and txFindByIdWithRelations.
   */
  private async loadMeasurementWithRelations(
    executor: DbExecutor,
    id: number
  ): Promise<MeasurementWithRelations | null> {
    // Get measurement
    const measurementResult = await executor
      .select()
      .from(measurements)
      .where(eq(measurements.id, id))
      .limit(1)

    const measurement = measurementResult[0]
    if (!measurement) {
      return null
    }

    // Get contract if exists
    let contract: MeasurementContract | null = null
    if (measurement.contractId) {
      const contractResult = await executor
        .select({
          id: contracts.id,
          contractNumber: contracts.contractNumber,
          title: contracts.title,
          unitType: contracts.unitType,
        })
        .from(contracts)
        .where(eq(contracts.id, measurement.contractId))
        .limit(1)

      contract = contractResult[0] ?? null
    }

    // Get attachments
    const attachments = await executor
      .select()
      .from(measurementAttachments)
      .where(eq(measurementAttachments.measurementId, id))

    return {
      ...measurement,
      contract,
      attachments: attachments as MeasurementAttachment[],
    }
  }

  async findById(id: number): Promise<Measurement | null> {
    const result = await this.db.select().from(measurements).where(eq(measurements.id, id)).limit(1)

    return result[0] ?? null
  }

  async findByIdWithRelations(id: number): Promise<MeasurementWithRelations | null> {
    return this.loadMeasurementWithRelations(this.db, id)
  }

  async findAll(options?: MeasurementQueryOptions): Promise<Measurement[]> {
    const limit = this.clampLimit(options?.limit)

    return this.db
      .select()
      .from(measurements)
      .orderBy(desc(measurements.createdAt))
      .limit(limit)
      .offset(options?.offset ?? 0)
  }

  async findByContractId(
    contractId: number,
    options?: MeasurementQueryOptions
  ): Promise<Measurement[]> {
    const limit = this.clampLimit(options?.limit)

    return this.db
      .select()
      .from(measurements)
      .where(eq(measurements.contractId, contractId))
      .orderBy(desc(measurements.createdAt))
      .limit(limit)
      .offset(options?.offset ?? 0)
  }

  async findByDriverId(
    driverId: number,
    options?: MeasurementQueryOptions
  ): Promise<Measurement[]> {
    const limit = this.clampLimit(options?.limit)

    return this.db
      .select()
      .from(measurements)
      .where(eq(measurements.driverId, driverId))
      .orderBy(desc(measurements.createdAt))
      .limit(limit)
      .offset(options?.offset ?? 0)
  }

  async findByUserId(userId: string, options?: MeasurementQueryOptions): Promise<Measurement[]> {
    const limit = this.clampLimit(options?.limit)

    return this.db
      .select()
      .from(measurements)
      .where(eq(measurements.userId, userId))
      .orderBy(desc(measurements.createdAt))
      .limit(limit)
      .offset(options?.offset ?? 0)
  }

  async findAllWithFilters(options?: ListMeasurementsOptions): Promise<Measurement[]> {
    const limit = this.clampLimit(options?.limit)
    const conditions = this.buildFilterConditions(options)

    let query = this.db.select().from(measurements)

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query
    }

    return query
      .orderBy(desc(measurements.createdAt))
      .limit(limit)
      .offset(options?.offset ?? 0)
  }

  async count(options?: Omit<ListMeasurementsOptions, 'limit' | 'offset'>): Promise<number> {
    const conditions = this.buildFilterConditions(options)

    let query = this.db.select({ count: count() }).from(measurements)

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query
    }

    const result = await query
    return result[0]?.count ?? 0
  }

  // Write operations
  async create(input: CreateMeasurementInput): Promise<Measurement> {
    return this.doCreate(this.db, input)
  }

  async update(id: number, input: UpdateMeasurementInput): Promise<Measurement | null> {
    return this.doUpdate(this.db, id, input)
  }

  async delete(id: number): Promise<boolean> {
    return this.doDelete(this.db, id)
  }

  // Aggregation queries
  async findUniqueDrivers(): Promise<UniqueDriver[]> {
    const result = await this.db
      .selectDistinct({
        driverId: measurements.driverId,
        driver: measurements.driver,
      })
      .from(measurements)
      .orderBy(measurements.driver)

    return result
  }

  async findUniquePlates(): Promise<UniqueValue[]> {
    const result = await this.db
      .selectDistinct({
        value: measurements.plate,
      })
      .from(measurements)
      .where(isNotNull(measurements.plate))
      .orderBy(measurements.plate)

    return result
  }

  async findUniqueClients(): Promise<UniqueValue[]> {
    const result = await this.db
      .selectDistinct({
        value: measurements.client,
      })
      .from(measurements)
      .orderBy(measurements.client)

    return result
  }

  // Transactional read methods
  async txFindById(ctx: TransactionContext, id: number): Promise<Measurement | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(measurements).where(eq(measurements.id, id)).limit(1)

    return result[0] ?? null
  }

  async txFindByIdWithRelations(
    ctx: TransactionContext,
    id: number
  ): Promise<MeasurementWithRelations | null> {
    const tx = unwrapTransactionContext(ctx)
    return this.loadMeasurementWithRelations(tx, id)
  }

  // Transactional write methods
  async txCreate(ctx: TransactionContext, input: CreateMeasurementInput): Promise<Measurement> {
    const tx = unwrapTransactionContext(ctx)
    return this.doCreate(tx, input)
  }

  async txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateMeasurementInput
  ): Promise<Measurement | null> {
    const tx = unwrapTransactionContext(ctx)
    return this.doUpdate(tx, id, input)
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    return this.doDelete(tx, id)
  }

  async txDeleteMany(ctx: TransactionContext, ids: number[]): Promise<number[]> {
    if (ids.length === 0) return []

    const tx = unwrapTransactionContext(ctx)

    // First, get the IDs that actually exist
    const existingRows = await tx
      .select({ id: measurements.id })
      .from(measurements)
      .where(inArray(measurements.id, ids))

    const existingIds = existingRows.map((row) => row.id)

    if (existingIds.length === 0) return []

    // Delete them
    await tx.delete(measurements).where(inArray(measurements.id, existingIds))

    return existingIds
  }

  // Internal helpers for create/update/delete
  private async doCreate(
    executor: DbExecutor,
    input: CreateMeasurementInput
  ): Promise<Measurement> {
    const result = await executor
      .insert(measurements)
      .values({
        contractId: input.contractId,
        userId: input.userId,
        driverId: input.driverId ?? null,
        client: input.client,
        driver: input.driver,
        plate: input.plate,
        contractDate: input.contractDate,
        time: input.time ?? null,
        ticket: input.ticket ?? null,
        netWeight: input.netWeight ?? null,
        finalDisposition: input.finalDisposition ?? null,
        tipoMedicao: input.tipoMedicao ?? null,
        kmInicial: input.kmInicial ?? null,
        kmFinal: input.kmFinal ?? null,
        custoViagem: input.custoViagem ?? null,
        amountToPay: input.amountToPay,
        aliquot: input.aliquot,
        iss: input.iss,
        ir: input.ir,
        pricePerTon: input.pricePerTon ?? null,
        issRate: input.issRate ?? null,
        irRate: input.irRate ?? null,
        observations: input.observations ?? null,
        status: input.status ?? 'Em Aberto',
      })
      .returning()

    return result[0]!
  }

  private async doUpdate(
    executor: DbExecutor,
    id: number,
    input: UpdateMeasurementInput
  ): Promise<Measurement | null> {
    // Build update object with only provided fields
    const updateData: Record<string, unknown> = {}

    if (input.contractId !== undefined) updateData.contractId = input.contractId
    if (input.driverId !== undefined) updateData.driverId = input.driverId
    if (input.client !== undefined) updateData.client = input.client
    if (input.driver !== undefined) updateData.driver = input.driver
    if (input.plate !== undefined) updateData.plate = input.plate
    if (input.contractDate !== undefined) updateData.contractDate = input.contractDate
    if (input.time !== undefined) updateData.time = input.time
    if (input.ticket !== undefined) updateData.ticket = input.ticket
    if (input.netWeight !== undefined) updateData.netWeight = input.netWeight
    if (input.finalDisposition !== undefined) updateData.finalDisposition = input.finalDisposition
    if (input.tipoMedicao !== undefined) updateData.tipoMedicao = input.tipoMedicao
    if (input.kmInicial !== undefined) updateData.kmInicial = input.kmInicial
    if (input.kmFinal !== undefined) updateData.kmFinal = input.kmFinal
    if (input.custoViagem !== undefined) updateData.custoViagem = input.custoViagem
    if (input.amountToPay !== undefined) updateData.amountToPay = input.amountToPay
    if (input.aliquot !== undefined) updateData.aliquot = input.aliquot
    if (input.iss !== undefined) updateData.iss = input.iss
    if (input.ir !== undefined) updateData.ir = input.ir
    if (input.pricePerTon !== undefined) updateData.pricePerTon = input.pricePerTon
    if (input.issRate !== undefined) updateData.issRate = input.issRate
    if (input.irRate !== undefined) updateData.irRate = input.irRate
    if (input.observations !== undefined) updateData.observations = input.observations
    if (input.status !== undefined) updateData.status = input.status

    if (Object.keys(updateData).length === 0) {
      // No fields to update, just return existing
      const existing = await executor
        .select()
        .from(measurements)
        .where(eq(measurements.id, id))
        .limit(1)
      return existing[0] ?? null
    }

    const result = await executor
      .update(measurements)
      .set(updateData)
      .where(eq(measurements.id, id))
      .returning()

    return result[0] ?? null
  }

  private async doDelete(executor: DbExecutor, id: number): Promise<boolean> {
    const result = await executor
      .delete(measurements)
      .where(eq(measurements.id, id))
      .returning({ id: measurements.id })

    return result.length > 0
  }
}
