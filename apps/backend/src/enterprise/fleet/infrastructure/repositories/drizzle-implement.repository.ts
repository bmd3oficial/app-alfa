import { and, eq, type SQL, sql } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { implements_ } from '@/shared/infra/database/schema/fleet'
import type {
  CreateImplementData,
  Implement,
  UpdateImplementData,
} from '../../domain/implement/implement.entity'
import type {
  ImplementFilters,
  ImplementRepository,
  ImplementWithExpiringDoc,
} from '../../domain/implement/implement.repository'
import type { AnttStatus } from '../../domain/implement/value-objects/antt-status.vo'
import { ChassisSchema } from '../../domain/implement/value-objects/chassis.vo'
import { ImplementIdSchema } from '../../domain/implement/value-objects/implement-id.vo'
import type { IpvaStatus } from '../../domain/implement/value-objects/ipva-status.vo'

export class DrizzleImplementRepository implements ImplementRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<Implement | null> {
    const results = await this.db
      .select()
      .from(implements_)
      .where(eq(implements_.id, Number.parseInt(id)))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async txFindById(ctx: TransactionContext, id: string): Promise<Implement | null> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx
      .select()
      .from(implements_)
      .where(eq(implements_.id, Number.parseInt(id)))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async findByChassis(chassis: string): Promise<Implement | null> {
    const results = await this.db
      .select()
      .from(implements_)
      .where(eq(implements_.chassi, chassis))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async txFindByChassis(ctx: TransactionContext, chassis: string): Promise<Implement | null> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx
      .select()
      .from(implements_)
      .where(eq(implements_.chassi, chassis))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async findByPlate(plate: string): Promise<Implement | null> {
    const results = await this.db
      .select()
      .from(implements_)
      .where(eq(implements_.placa, plate))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async txFindByPlate(ctx: TransactionContext, plate: string): Promise<Implement | null> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx
      .select()
      .from(implements_)
      .where(eq(implements_.placa, plate))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async findMany(filters?: ImplementFilters): Promise<Implement[]> {
    const conditions: SQL[] = []

    if (filters?.type) {
      conditions.push(eq(implements_.tipo, filters.type))
    }

    if (filters?.status) {
      conditions.push(eq(implements_.status, filters.status))
    }

    if (filters?.vehicleId) {
      conditions.push(eq(implements_.veiculoId, Number.parseInt(filters.vehicleId)))
    }

    // Soft delete: exclude deleted by default (includeDeleted !== true)
    if (filters?.includeDeleted !== true) {
      conditions.push(eq(implements_.status, 'Ativo'))
    }

    const query = this.db.select().from(implements_)

    if (conditions.length > 0) {
      query.where(and(...conditions))
    }

    const limit = Math.min(filters?.limit ?? 1000, 10000)
    const offset = filters?.offset ?? 0

    const results = await query.limit(limit).offset(offset)

    return results.map((row) => this.mapToEntity(row))
  }

  async findExpiringDocuments(daysUntilExpiration: number): Promise<ImplementWithExpiringDoc[]> {
    const now = new Date()
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + daysUntilExpiration)

    const results = await this.db
      .select()
      .from(implements_)
      .where(
        sql`(
          (${implements_.dataVencimentoIpva} IS NOT NULL AND ${implements_.dataVencimentoIpva} BETWEEN ${sql.raw(`'${now.toISOString()}'`)} AND ${sql.raw(`'${futureDate.toISOString()}'`)}) OR
          (${implements_.dataVencimentoAntt} IS NOT NULL AND ${implements_.dataVencimentoAntt} BETWEEN ${sql.raw(`'${now.toISOString()}'`)} AND ${sql.raw(`'${futureDate.toISOString()}'`)})
        )`
      )

    const expiringDocs: ImplementWithExpiringDoc[] = []

    for (const row of results) {
      const implement = this.mapToEntity(row)

      if (
        row.dataVencimentoIpva &&
        row.dataVencimentoIpva >= now &&
        row.dataVencimentoIpva <= futureDate
      ) {
        expiringDocs.push({
          implement,
          documentType: 'ipva',
          expiresAt: row.dataVencimentoIpva,
          daysUntilExpiration: Math.floor(
            (row.dataVencimentoIpva.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          ),
        })
      }

      if (
        row.dataVencimentoAntt &&
        row.dataVencimentoAntt >= now &&
        row.dataVencimentoAntt <= futureDate
      ) {
        expiringDocs.push({
          implement,
          documentType: 'antt',
          expiresAt: row.dataVencimentoAntt,
          daysUntilExpiration: Math.floor(
            (row.dataVencimentoAntt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          ),
        })
      }
    }

    return expiringDocs
  }

  async create(data: CreateImplementData): Promise<Implement> {
    const results = await this.db
      .insert(implements_)
      .values({
        modelo: data.model ?? '',
        montadora: data.manufacturer ?? '',
        tipo: data.type ?? '',
        placa: data.plate ?? null,
        chassi: data.chassis,
        renavam: data.renavam ?? null,
        ano: data.year?.toString() ?? null,
        statusIpva: this.mapIpvaStatusToEnum(data.ipvaStatus ?? 'Não possui'),
        statusAntt: this.mapAnttStatusToEnum(data.anttStatus ?? 'Não possui'),
        dataVencimentoIpva: data.ipvaValidUntil ?? null,
        dataVencimentoAntt: data.anttValidUntil ?? null,
        veiculoId: data.vehicleId ? Number.parseInt(data.vehicleId) : null,
        observacoes: data.notes ?? null,
        status: data.status ?? 'Ativo',
      })
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError(
        'Implement',
        'database insert did not return created record'
      )
    }

    return this.mapToEntity(results[0])
  }

  async txCreate(ctx: TransactionContext, data: CreateImplementData): Promise<Implement> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx
      .insert(implements_)
      .values({
        modelo: data.model ?? '',
        montadora: data.manufacturer ?? '',
        tipo: data.type ?? '',
        placa: data.plate ?? null,
        chassi: data.chassis,
        renavam: data.renavam ?? null,
        ano: data.year?.toString() ?? null,
        statusIpva: this.mapIpvaStatusToEnum(data.ipvaStatus ?? 'Não possui'),
        statusAntt: this.mapAnttStatusToEnum(data.anttStatus ?? 'Não possui'),
        dataVencimentoIpva: data.ipvaValidUntil ?? null,
        dataVencimentoAntt: data.anttValidUntil ?? null,
        veiculoId: data.vehicleId ? Number.parseInt(data.vehicleId) : null,
        observacoes: data.notes ?? null,
        status: data.status ?? 'Ativo',
      })
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError(
        'Implement',
        'database insert did not return created record'
      )
    }

    return this.mapToEntity(results[0])
  }

  async update(id: string, data: UpdateImplementData): Promise<Implement> {
    const updateValues: Partial<typeof implements_.$inferInsert> = {}

    if (data.model !== undefined) updateValues.modelo = data.model ?? ''
    if (data.manufacturer !== undefined) updateValues.montadora = data.manufacturer ?? ''
    if (data.type !== undefined) updateValues.tipo = data.type ?? ''
    if (data.plate !== undefined) updateValues.placa = data.plate ?? null
    if (data.chassis !== undefined) updateValues.chassi = data.chassis
    if (data.renavam !== undefined) updateValues.renavam = data.renavam ?? null
    if (data.year !== undefined) updateValues.ano = data.year?.toString() ?? null
    if (data.vehicleId !== undefined)
      updateValues.veiculoId = data.vehicleId ? Number.parseInt(data.vehicleId) : null
    if (data.notes !== undefined) updateValues.observacoes = data.notes ?? null
    if (data.status !== undefined) updateValues.status = data.status

    if (data.ipvaValidUntil !== undefined) {
      updateValues.dataVencimentoIpva = data.ipvaValidUntil
      if (data.ipvaStatus) {
        updateValues.statusIpva = this.mapIpvaStatusToEnum(data.ipvaStatus)
      }
    }

    if (data.anttValidUntil !== undefined) {
      updateValues.dataVencimentoAntt = data.anttValidUntil
      if (data.anttStatus) {
        updateValues.statusAntt = this.mapAnttStatusToEnum(data.anttStatus)
      }
    }

    const results = await this.db
      .update(implements_)
      .set(updateValues)
      .where(eq(implements_.id, Number.parseInt(id)))
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError(
        'Implement',
        'database update did not return updated record'
      )
    }

    return this.mapToEntity(results[0])
  }

  async txUpdate(
    ctx: TransactionContext,
    id: string,
    data: UpdateImplementData
  ): Promise<Implement> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const updateValues: Partial<typeof implements_.$inferInsert> = {}

    if (data.model !== undefined) updateValues.modelo = data.model ?? ''
    if (data.manufacturer !== undefined) updateValues.montadora = data.manufacturer ?? ''
    if (data.type !== undefined) updateValues.tipo = data.type ?? ''
    if (data.plate !== undefined) updateValues.placa = data.plate ?? null
    if (data.chassis !== undefined) updateValues.chassi = data.chassis
    if (data.renavam !== undefined) updateValues.renavam = data.renavam ?? null
    if (data.year !== undefined) updateValues.ano = data.year?.toString() ?? null
    if (data.vehicleId !== undefined)
      updateValues.veiculoId = data.vehicleId ? Number.parseInt(data.vehicleId) : null
    if (data.notes !== undefined) updateValues.observacoes = data.notes ?? null
    if (data.status !== undefined) updateValues.status = data.status

    if (data.ipvaValidUntil !== undefined) {
      updateValues.dataVencimentoIpva = data.ipvaValidUntil
      if (data.ipvaStatus) {
        updateValues.statusIpva = this.mapIpvaStatusToEnum(data.ipvaStatus)
      }
    }

    if (data.anttValidUntil !== undefined) {
      updateValues.dataVencimentoAntt = data.anttValidUntil
      if (data.anttStatus) {
        updateValues.statusAntt = this.mapAnttStatusToEnum(data.anttStatus)
      }
    }

    const results = await dbOrTx
      .update(implements_)
      .set(updateValues)
      .where(eq(implements_.id, Number.parseInt(id)))
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError(
        'Implement',
        'database update did not return updated record'
      )
    }

    return this.mapToEntity(results[0])
  }

  async delete(id: string): Promise<void> {
    await this.db
      .update(implements_)
      .set({ status: 'Inativo' })
      .where(eq(implements_.id, Number.parseInt(id)))
  }

  async txDelete(ctx: TransactionContext, id: string): Promise<void> {
    const dbOrTx = unwrapTransactionContext(ctx)
    // Soft delete: set status to 'Inativo'
    await dbOrTx
      .update(implements_)
      .set({ status: 'Inativo' })
      .where(eq(implements_.id, Number.parseInt(id)))
  }

  private mapToEntity(row: typeof implements_.$inferSelect): Implement {
    return {
      id: ImplementIdSchema.parse(row.id),
      model: row.modelo || null,
      manufacturer: row.montadora || null,
      type: row.tipo || null,
      plate: row.placa ?? null,
      chassis: ChassisSchema.parse(row.chassi),
      renavam: row.renavam ?? undefined,
      year: row.ano ? Number.parseInt(row.ano) : null,
      ipvaStatus: this.mapEnumToIpvaStatus(row.statusIpva),
      ipvaValidUntil: row.dataVencimentoIpva ?? undefined,
      anttStatus: this.mapEnumToAnttStatus(row.statusAntt),
      anttValidUntil: row.dataVencimentoAntt ?? undefined,
      vehicleId: row.veiculoId?.toString() ?? null,
      notes: row.observacoes ?? null,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: undefined, // No deletedAt column in schema yet
    }
  }

  private mapIpvaStatusToEnum(status: IpvaStatus): 'Pago' | 'Pendente' | 'Isento' | 'Parcelado' {
    if (status === 'Em dia') return 'Pago'
    if (status === 'Vencido') return 'Pendente'
    if (status === 'Não possui') return 'Isento'
    return 'Isento'
  }

  private mapEnumToIpvaStatus(enumValue: string | null): IpvaStatus {
    if (!enumValue || enumValue === 'Isento') return 'Não possui'
    if (enumValue === 'Pago') return 'Em dia'
    return 'Vencido'
  }

  private mapAnttStatusToEnum(status: AnttStatus): 'Pago' | 'Pendente' | 'Isento' | 'Parcelado' {
    if (status === 'Em dia') return 'Pago'
    if (status === 'Vencido') return 'Pendente'
    if (status === 'Não possui') return 'Isento'
    return 'Isento'
  }

  private mapEnumToAnttStatus(enumValue: string | null): AnttStatus {
    if (!enumValue || enumValue === 'Isento') return 'Não possui'
    if (enumValue === 'Pago') return 'Em dia'
    return 'Vencido'
  }
}
