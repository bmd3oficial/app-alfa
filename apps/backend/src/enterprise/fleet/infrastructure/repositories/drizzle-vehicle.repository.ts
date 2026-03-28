import { and, eq, type SQL, sql } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { vehicles } from '@/shared/infra/database/schema/fleet'
import type { DocumentStatus } from '../../domain/vehicle/value-objects/document-status.vo'
import { PlacaSchema } from '../../domain/vehicle/value-objects/placa.vo'
import { VehicleIdSchema } from '../../domain/vehicle/value-objects/vehicle-id.vo'
import type {
  CreateVehicleData,
  UpdateVehicleData,
  Vehicle,
} from '../../domain/vehicle/vehicle.entity'
import type {
  VehicleFilters,
  VehicleRepository,
  VehicleWithExpiringDoc,
} from '../../domain/vehicle/vehicle.repository'

export class DrizzleVehicleRepository implements VehicleRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<Vehicle | null> {
    const results = await this.db
      .select()
      .from(vehicles)
      .where(eq(vehicles.id, Number.parseInt(id)))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async txFindById(ctx: TransactionContext, id: string): Promise<Vehicle | null> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx
      .select()
      .from(vehicles)
      .where(eq(vehicles.id, Number.parseInt(id)))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async findByPlate(plate: string): Promise<Vehicle | null> {
    const results = await this.db.select().from(vehicles).where(eq(vehicles.placa, plate)).limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async txFindByPlate(ctx: TransactionContext, plate: string): Promise<Vehicle | null> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx.select().from(vehicles).where(eq(vehicles.placa, plate)).limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async findMany(filters?: VehicleFilters): Promise<Vehicle[]> {
    const conditions: SQL[] = []

    if (filters?.type) {
      conditions.push(eq(vehicles.tipo, filters.type))
    }

    if (filters?.category) {
      conditions.push(eq(vehicles.categoria, filters.category))
    }

    // Soft delete: exclude deleted by default (includeDeleted !== true)
    if (filters?.includeDeleted !== true) {
      conditions.push(eq(vehicles.status, 'Ativo'))
    }

    const query = this.db.select().from(vehicles)

    if (conditions.length > 0) {
      query.where(and(...conditions))
    }

    const limit = Math.min(filters?.limit ?? 1000, 10000)
    const offset = filters?.offset ?? 0

    const results = await query.limit(limit).offset(offset)

    return results.map((row) => this.mapToEntity(row))
  }

  async findExpiringDocuments(daysUntilExpiration: number): Promise<VehicleWithExpiringDoc[]> {
    const now = new Date()
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + daysUntilExpiration)

    const results = await this.db
      .select()
      .from(vehicles)
      .where(
        sql`(
          (${vehicles.dataVencimentoIpva} IS NOT NULL AND ${vehicles.dataVencimentoIpva} BETWEEN ${sql.raw(`'${now.toISOString()}'`)} AND ${sql.raw(`'${futureDate.toISOString()}'`)}) OR
          (${vehicles.dataVencimentoAntt} IS NOT NULL AND ${vehicles.dataVencimentoAntt} BETWEEN ${sql.raw(`'${now.toISOString()}'`)} AND ${sql.raw(`'${futureDate.toISOString()}'`)}) OR
          (${vehicles.dataVencimentoTacografo} IS NOT NULL AND ${vehicles.dataVencimentoTacografo} BETWEEN ${sql.raw(`'${now.toISOString()}'`)} AND ${sql.raw(`'${futureDate.toISOString()}'`)})
        )`
      )

    const expiringDocs: VehicleWithExpiringDoc[] = []

    for (const row of results) {
      const vehicle = this.mapToEntity(row)

      if (
        row.dataVencimentoIpva &&
        row.dataVencimentoIpva >= now &&
        row.dataVencimentoIpva <= futureDate
      ) {
        expiringDocs.push({
          vehicle,
          documentType: 'ipva',
          validUntil: row.dataVencimentoIpva,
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
          vehicle,
          documentType: 'antt',
          validUntil: row.dataVencimentoAntt,
          daysUntilExpiration: Math.floor(
            (row.dataVencimentoAntt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          ),
        })
      }

      if (
        row.dataVencimentoTacografo &&
        row.dataVencimentoTacografo >= now &&
        row.dataVencimentoTacografo <= futureDate
      ) {
        expiringDocs.push({
          vehicle,
          documentType: 'tacografo',
          validUntil: row.dataVencimentoTacografo,
          daysUntilExpiration: Math.floor(
            (row.dataVencimentoTacografo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          ),
        })
      }
    }

    return expiringDocs
  }

  async findByStatus(
    documentType: 'ipva' | 'antt' | 'tacografo',
    status: DocumentStatus
  ): Promise<Vehicle[]> {
    // Note: The schema uses different status enums ('Pago', 'Pendente', etc.)
    // Mapping from DocumentStatus to schema enums
    let condition: SQL

    if (documentType === 'ipva') {
      condition = this.mapStatusToEnum(status, 'ipva')
    } else if (documentType === 'antt') {
      condition = this.mapStatusToEnum(status, 'antt')
    } else {
      condition = this.mapStatusToEnum(status, 'tacografo')
    }

    const results = await this.db.select().from(vehicles).where(condition)

    return results.map((row) => this.mapToEntity(row))
  }

  async create(data: CreateVehicleData): Promise<Vehicle> {
    const results = await this.db
      .insert(vehicles)
      .values({
        tipo: data.type,
        categoria: data.category ?? ('N/A' as string),
        modelo: data.model,
        ano: data.manufactureYear,
        anoModelo: data.modelYear,
        placa: data.plate,
        chassi: data.chassis,
        statusIpva: this.mapDocumentStatusToEnum(data.ipvaStatus ?? 'Não possui'),
        statusAntt: this.mapDocumentStatusToEnum(data.anttStatus ?? 'Não possui'),
        statusTacografo: this.mapDocumentStatusToEnum(data.tachographStatus ?? 'Não possui'),
        dataVencimentoIpva: data.ipvaValidUntil,
        dataVencimentoAntt: data.anttValidUntil,
        dataVencimentoTacografo: data.tachographValidUntil,
        status: 'Ativo',
      })
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError(
        'Vehicle',
        'database insert did not return created record'
      )
    }

    return this.mapToEntity(results[0])
  }

  async txCreate(ctx: TransactionContext, data: CreateVehicleData): Promise<Vehicle> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx
      .insert(vehicles)
      .values({
        tipo: data.type,
        categoria: data.category ?? ('N/A' as string),
        modelo: data.model,
        ano: data.manufactureYear,
        anoModelo: data.modelYear,
        placa: data.plate,
        chassi: data.chassis,
        statusIpva: this.mapDocumentStatusToEnum(data.ipvaStatus ?? 'Não possui'),
        statusAntt: this.mapDocumentStatusToEnum(data.anttStatus ?? 'Não possui'),
        statusTacografo: this.mapDocumentStatusToEnum(data.tachographStatus ?? 'Não possui'),
        dataVencimentoIpva: data.ipvaValidUntil,
        dataVencimentoAntt: data.anttValidUntil,
        dataVencimentoTacografo: data.tachographValidUntil,
        status: 'Ativo',
      })
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError(
        'Vehicle',
        'database insert did not return created record'
      )
    }

    return this.mapToEntity(results[0])
  }

  async update(id: string, data: UpdateVehicleData): Promise<Vehicle> {
    const updateValues: Partial<typeof vehicles.$inferInsert> = {}

    if (data.plate !== undefined) updateValues.placa = data.plate
    if (data.chassis !== undefined) updateValues.chassi = data.chassis
    if (data.type !== undefined) updateValues.tipo = data.type
    if (data.category !== undefined) updateValues.categoria = data.category as string
    if (data.model !== undefined) updateValues.modelo = data.model
    if (data.manufactureYear !== undefined) updateValues.ano = data.manufactureYear
    if (data.modelYear !== undefined) updateValues.anoModelo = data.modelYear

    if (data.ipvaValidUntil !== undefined) {
      updateValues.dataVencimentoIpva = data.ipvaValidUntil
      if (data.ipvaStatus) {
        updateValues.statusIpva = this.mapDocumentStatusToEnum(data.ipvaStatus)
      }
    }

    if (data.anttValidUntil !== undefined) {
      updateValues.dataVencimentoAntt = data.anttValidUntil
      if (data.anttStatus) {
        updateValues.statusAntt = this.mapDocumentStatusToEnum(data.anttStatus)
      }
    }

    if (data.tachographValidUntil !== undefined) {
      updateValues.dataVencimentoTacografo = data.tachographValidUntil
      if (data.tachographStatus) {
        updateValues.statusTacografo = this.mapDocumentStatusToEnum(data.tachographStatus)
      }
    }

    const results = await this.db
      .update(vehicles)
      .set(updateValues)
      .where(eq(vehicles.id, Number.parseInt(id)))
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError(
        'Vehicle',
        'database update did not return updated record'
      )
    }

    return this.mapToEntity(results[0])
  }

  async txUpdate(ctx: TransactionContext, id: string, data: UpdateVehicleData): Promise<Vehicle> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const updateValues: Partial<typeof vehicles.$inferInsert> = {}

    if (data.plate !== undefined) updateValues.placa = data.plate
    if (data.chassis !== undefined) updateValues.chassi = data.chassis
    if (data.type !== undefined) updateValues.tipo = data.type
    if (data.category !== undefined) updateValues.categoria = data.category as string
    if (data.model !== undefined) updateValues.modelo = data.model
    if (data.manufactureYear !== undefined) updateValues.ano = data.manufactureYear
    if (data.modelYear !== undefined) updateValues.anoModelo = data.modelYear

    if (data.ipvaValidUntil !== undefined) {
      updateValues.dataVencimentoIpva = data.ipvaValidUntil
      if (data.ipvaStatus) {
        updateValues.statusIpva = this.mapDocumentStatusToEnum(data.ipvaStatus)
      }
    }

    if (data.anttValidUntil !== undefined) {
      updateValues.dataVencimentoAntt = data.anttValidUntil
      if (data.anttStatus) {
        updateValues.statusAntt = this.mapDocumentStatusToEnum(data.anttStatus)
      }
    }

    if (data.tachographValidUntil !== undefined) {
      updateValues.dataVencimentoTacografo = data.tachographValidUntil
      if (data.tachographStatus) {
        updateValues.statusTacografo = this.mapDocumentStatusToEnum(data.tachographStatus)
      }
    }

    const results = await dbOrTx
      .update(vehicles)
      .set(updateValues)
      .where(eq(vehicles.id, Number.parseInt(id)))
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError(
        'Vehicle',
        'database update did not return updated record'
      )
    }

    return this.mapToEntity(results[0])
  }

  async delete(id: string): Promise<void> {
    await this.db
      .update(vehicles)
      .set({ status: 'Inativo', deletedAt: new Date() })
      .where(eq(vehicles.id, Number.parseInt(id)))
  }

  async txDelete(ctx: TransactionContext, id: string): Promise<void> {
    const dbOrTx = unwrapTransactionContext(ctx)
    // Soft delete: set status to 'Inativo' + deletedAt timestamp
    await dbOrTx
      .update(vehicles)
      .set({ status: 'Inativo', deletedAt: new Date() })
      .where(eq(vehicles.id, Number.parseInt(id)))
  }

  private mapToEntity(row: typeof vehicles.$inferSelect): Vehicle {
    return {
      id: VehicleIdSchema.parse(row.id.toString()),
      plate: PlacaSchema.parse(row.placa),
      chassis: row.chassi,
      type: row.tipo,
      category: row.categoria ?? undefined,
      model: row.modelo,
      manufactureYear: row.ano ?? 0,
      modelYear: row.anoModelo ?? 0,
      ipvaStatus: this.mapEnumToDocumentStatus(row.statusIpva),
      ipvaValidUntil: row.dataVencimentoIpva ?? undefined,
      anttStatus: this.mapEnumToDocumentStatus(row.statusAntt),
      anttValidUntil: row.dataVencimentoAntt ?? undefined,
      tachographStatus: this.mapEnumToDocumentStatus(row.statusTacografo),
      tachographValidUntil: row.dataVencimentoTacografo ?? undefined,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt ?? undefined,
    }
  }

  private mapDocumentStatusToEnum(
    status: DocumentStatus
  ): 'Pago' | 'Pendente' | 'Isento' | 'Parcelado' {
    // Map from domain DocumentStatus to schema enums
    if (status === 'Em dia') return 'Pago'
    if (status === 'Vencido') return 'Pendente'
    if (status === 'Não possui') return 'Isento'
    return 'Pendente'
  }

  private mapEnumToDocumentStatus(enumValue: string | null): DocumentStatus | undefined {
    if (!enumValue) return undefined
    if (enumValue === 'Pago') return 'Em dia'
    if (enumValue === 'Pendente') return 'Vencido'
    if (enumValue === 'Isento') return 'Não possui'
    return 'Não possui'
  }

  private mapStatusToEnum(status: DocumentStatus, type: 'ipva' | 'antt' | 'tacografo'): SQL {
    const enumValue = this.mapDocumentStatusToEnum(status) as
      | 'Pago'
      | 'Pendente'
      | 'Isento'
      | 'Parcelado'

    if (type === 'ipva') {
      return eq(vehicles.statusIpva, enumValue)
    } else if (type === 'antt') {
      return eq(vehicles.statusAntt, enumValue)
    } else {
      return eq(vehicles.statusTacografo, enumValue)
    }
  }
}
