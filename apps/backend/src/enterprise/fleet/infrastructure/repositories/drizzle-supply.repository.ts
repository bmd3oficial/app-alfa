import { and, desc, eq, ilike, or, type SQL } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { supplies } from '@/shared/infra/database/schema/fleet'
import type { CreateSupplyData, Supply, UpdateSupplyData } from '../../domain/supply/supply.entity'
import type { SupplyFilters, SupplyRepository } from '../../domain/supply/supply.repository'

export class DrizzleSupplyRepository implements SupplyRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<Supply | null> {
    const result = await this.db.select().from(supplies).where(eq(supplies.id, id)).limit(1)

    return result[0] ? this.mapToEntity(result[0]) : null
  }

  async txFindById(ctx: TransactionContext, id: number): Promise<Supply | null> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const result = await dbOrTx.select().from(supplies).where(eq(supplies.id, id)).limit(1)

    return result[0] ? this.mapToEntity(result[0]) : null
  }

  async findMany(filters?: SupplyFilters): Promise<Supply[]> {
    const conditions: SQL[] = []

    if (filters?.status) {
      conditions.push(eq(supplies.status, filters.status))
    }

    if (filters?.search?.trim()) {
      const search = `%${filters.search.trim()}%`
      conditions.push(
        or(
          ilike(supplies.fornecedor, search),
          ilike(supplies.placa, search),
          ilike(supplies.motorista, search),
          ilike(supplies.cliente, search)
        )!
      )
    }

    if (filters?.includeDeleted !== true && !filters?.status) {
      conditions.push(eq(supplies.status, 'Ativo'))
    }

    const query = this.db.select().from(supplies).orderBy(desc(supplies.dataHora))

    if (conditions.length > 0) {
      query.where(and(...conditions))
    }

    const limit = Math.min(filters?.limit ?? 1000, 10000)
    const offset = filters?.offset ?? 0
    const result = await query.limit(limit).offset(offset)

    return result.map((row) => this.mapToEntity(row))
  }

  async create(data: CreateSupplyData): Promise<Supply> {
    const result = await this.db
      .insert(supplies)
      .values({
        fornecedor: data.supplierName,
        dataHora: data.suppliedAt,
        placa: data.vehiclePlate,
        motorista: data.driverName,
        km: data.odometer,
        cliente: data.clientName ?? null,
        costCenterId: data.costCenterId ?? null,
        anexos: data.attachments ?? null,
        observacoes: data.notes ?? null,
        status: data.status ?? 'Ativo',
      })
      .returning()

    if (!result[0]) {
      throw new EntityCreationFailedError('Supply', 'database insert did not return created record')
    }

    return this.mapToEntity(result[0])
  }

  async txCreate(ctx: TransactionContext, data: CreateSupplyData): Promise<Supply> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const result = await dbOrTx
      .insert(supplies)
      .values({
        fornecedor: data.supplierName,
        dataHora: data.suppliedAt,
        placa: data.vehiclePlate,
        motorista: data.driverName,
        km: data.odometer,
        cliente: data.clientName ?? null,
        costCenterId: data.costCenterId ?? null,
        anexos: data.attachments ?? null,
        observacoes: data.notes ?? null,
        status: data.status ?? 'Ativo',
      })
      .returning()

    if (!result[0]) {
      throw new EntityCreationFailedError('Supply', 'database insert did not return created record')
    }

    return this.mapToEntity(result[0])
  }

  async update(id: number, data: UpdateSupplyData): Promise<Supply> {
    const updateValues: Partial<typeof supplies.$inferInsert> = {}

    if (data.supplierName !== undefined) updateValues.fornecedor = data.supplierName
    if (data.suppliedAt !== undefined) updateValues.dataHora = data.suppliedAt
    if (data.vehiclePlate !== undefined) updateValues.placa = data.vehiclePlate
    if (data.driverName !== undefined) updateValues.motorista = data.driverName
    if (data.odometer !== undefined) updateValues.km = data.odometer
    if (data.clientName !== undefined) updateValues.cliente = data.clientName ?? null
    if (data.costCenterId !== undefined) updateValues.costCenterId = data.costCenterId ?? null
    if (data.attachments !== undefined) updateValues.anexos = data.attachments ?? null
    if (data.notes !== undefined) updateValues.observacoes = data.notes ?? null
    if (data.status !== undefined) updateValues.status = data.status

    const result = await this.db
      .update(supplies)
      .set(updateValues)
      .where(eq(supplies.id, id))
      .returning()

    if (!result[0]) {
      throw new EntityCreationFailedError('Supply', 'database update did not return updated record')
    }

    return this.mapToEntity(result[0])
  }

  async txUpdate(ctx: TransactionContext, id: number, data: UpdateSupplyData): Promise<Supply> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const updateValues: Partial<typeof supplies.$inferInsert> = {}

    if (data.supplierName !== undefined) updateValues.fornecedor = data.supplierName
    if (data.suppliedAt !== undefined) updateValues.dataHora = data.suppliedAt
    if (data.vehiclePlate !== undefined) updateValues.placa = data.vehiclePlate
    if (data.driverName !== undefined) updateValues.motorista = data.driverName
    if (data.odometer !== undefined) updateValues.km = data.odometer
    if (data.clientName !== undefined) updateValues.cliente = data.clientName ?? null
    if (data.costCenterId !== undefined) updateValues.costCenterId = data.costCenterId ?? null
    if (data.attachments !== undefined) updateValues.anexos = data.attachments ?? null
    if (data.notes !== undefined) updateValues.observacoes = data.notes ?? null
    if (data.status !== undefined) updateValues.status = data.status

    const result = await dbOrTx
      .update(supplies)
      .set(updateValues)
      .where(eq(supplies.id, id))
      .returning()

    if (!result[0]) {
      throw new EntityCreationFailedError('Supply', 'database update did not return updated record')
    }

    return this.mapToEntity(result[0])
  }

  async delete(id: number): Promise<void> {
    await this.db.update(supplies).set({ status: 'Inativo' }).where(eq(supplies.id, id))
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<void> {
    const dbOrTx = unwrapTransactionContext(ctx)
    await dbOrTx.update(supplies).set({ status: 'Inativo' }).where(eq(supplies.id, id))
  }

  private mapToEntity(row: typeof supplies.$inferSelect): Supply {
    return {
      id: row.id,
      supplierName: row.fornecedor,
      suppliedAt: row.dataHora,
      vehiclePlate: row.placa,
      driverName: row.motorista,
      odometer: row.km,
      clientName: row.cliente,
      costCenterId: row.costCenterId,
      attachments: row.anexos,
      notes: row.observacoes,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}
