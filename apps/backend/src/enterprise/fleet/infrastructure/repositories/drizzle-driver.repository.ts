import { and, eq, gte, lte, type SQL, sql } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { drivers } from '@/shared/infra/database/schema/fleet'
import type { CreateDriverData, Driver, UpdateDriverData } from '../../domain/driver/driver.entity'
import type {
  DriverFilters,
  DriverRepository,
  DriverWithExpiringCnh,
} from '../../domain/driver/driver.repository'
import { CNHSchema } from '../../domain/driver/value-objects/cnh.vo'
import { CNHCategorySchema } from '../../domain/driver/value-objects/cnh-category.vo'
import { getCNHStatus } from '../../domain/driver/value-objects/cnh-status.vo'
import { CPFSchema } from '../../domain/driver/value-objects/cpf.vo'
import { DriverIdSchema } from '../../domain/driver/value-objects/driver-id.vo'
import { generateSecureRandomPassword } from './generate-secure-password'

export class DrizzleDriverRepository implements DriverRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<Driver | null> {
    const results = await this.db
      .select()
      .from(drivers)
      .where(eq(drivers.id, Number.parseInt(id)))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async txFindById(ctx: TransactionContext, id: string): Promise<Driver | null> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx
      .select()
      .from(drivers)
      .where(eq(drivers.id, Number.parseInt(id)))
      .limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async findByCpf(cpf: string): Promise<Driver | null> {
    const results = await this.db.select().from(drivers).where(eq(drivers.cpf, cpf)).limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async txFindByCpf(ctx: TransactionContext, cpf: string): Promise<Driver | null> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx.select().from(drivers).where(eq(drivers.cpf, cpf)).limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async findByCnh(cnh: string): Promise<Driver | null> {
    const results = await this.db.select().from(drivers).where(eq(drivers.numCnh, cnh)).limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async txFindByCnh(ctx: TransactionContext, cnh: string): Promise<Driver | null> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const results = await dbOrTx.select().from(drivers).where(eq(drivers.numCnh, cnh)).limit(1)

    return results[0] ? this.mapToEntity(results[0]) : null
  }

  async findMany(filters?: DriverFilters): Promise<Driver[]> {
    const conditions: SQL[] = []

    if (filters?.cnhCategory) {
      conditions.push(eq(drivers.cnh, filters.cnhCategory))
    }

    if (filters?.status) {
      conditions.push(eq(drivers.status, filters.status))
    }

    // Soft delete: exclude deleted by default (includeDeleted !== true)
    // Note: deletedAt column doesn't exist yet, will use status for now
    if (filters?.includeDeleted !== true) {
      conditions.push(eq(drivers.status, 'Ativo'))
    }

    const query = this.db.select().from(drivers)

    if (conditions.length > 0) {
      query.where(and(...conditions))
    }

    const limit = Math.min(filters?.limit ?? 1000, 10000)
    const offset = filters?.offset ?? 0

    const results = await query.limit(limit).offset(offset)
    return results.map((row) => this.mapToEntity(row))
  }

  async findExpiringCnh(daysUntilExpiration: number): Promise<DriverWithExpiringCnh[]> {
    const now = new Date()
    const expirationDate = new Date()
    expirationDate.setDate(now.getDate() + daysUntilExpiration)

    const results = await this.db
      .select()
      .from(drivers)
      .where(
        and(
          sql`${drivers.vencimentoCnh} IS NOT NULL`,
          gte(drivers.vencimentoCnh, now),
          lte(drivers.vencimentoCnh, expirationDate),
          eq(drivers.status, 'Ativo')
        )
      )

    return results
      .filter((row) => row.vencimentoCnh !== null)
      .map((row) => {
        const cnhValidUntil = row.vencimentoCnh!
        const diffTime = cnhValidUntil.getTime() - now.getTime()
        const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

        return {
          driver: this.mapToEntity(row),
          cnhValidUntil,
          daysUntilExpiration: daysRemaining,
        }
      })
  }

  async create(data: CreateDriverData): Promise<Driver> {
    const hashedPassword = await generateSecureRandomPassword()

    const results = await this.db
      .insert(drivers)
      .values({
        nome: data.name,
        cpf: data.cpf,
        email: data.email ?? `driver-${data.cpf}@alfa.temp`, // Required in schema
        password: hashedPassword,
        telefone: data.phone ?? 'N/A', // Required in schema
        rua: 'N/A', // Required in schema
        cnh: data.cnhCategory,
        numCnh: data.cnh,
        vencimentoCnh: data.cnhValidUntil,
        laudoToxicologico: 'Pendente', // Required in schema
        mopp: 'N/A', // Required in schema
        status: data.status ?? 'Ativo',
      })
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError('Driver', 'database insert did not return created record')
    }

    return this.mapToEntity(results[0])
  }

  async txCreate(ctx: TransactionContext, data: CreateDriverData): Promise<Driver> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const hashedPassword = await generateSecureRandomPassword()

    const results = await dbOrTx
      .insert(drivers)
      .values({
        nome: data.name,
        cpf: data.cpf,
        email: data.email ?? `driver-${data.cpf}@alfa.temp`, // Required in schema
        password: hashedPassword,
        telefone: data.phone ?? 'N/A', // Required in schema
        rua: 'N/A', // Required in schema
        cnh: data.cnhCategory,
        numCnh: data.cnh,
        vencimentoCnh: data.cnhValidUntil,
        laudoToxicologico: 'Pendente', // Required in schema
        mopp: 'N/A', // Required in schema
        status: data.status ?? 'Ativo',
      })
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError('Driver', 'database insert did not return created record')
    }

    return this.mapToEntity(results[0])
  }

  async update(id: string, data: UpdateDriverData): Promise<Driver> {
    const updateValues: Partial<typeof drivers.$inferInsert> = {}

    if (data.name !== undefined) updateValues.nome = data.name
    if (data.cpf !== undefined) updateValues.cpf = data.cpf
    if (data.cnh !== undefined) updateValues.numCnh = data.cnh
    if (data.cnhCategory !== undefined) updateValues.cnh = data.cnhCategory
    if (data.cnhValidUntil !== undefined) updateValues.vencimentoCnh = data.cnhValidUntil
    if (data.phone !== undefined) updateValues.telefone = (data.phone ?? null) as string
    if (data.email !== undefined) updateValues.email = (data.email ?? null) as string
    if (data.status !== undefined) updateValues.status = data.status

    const results = await this.db
      .update(drivers)
      .set(updateValues)
      .where(eq(drivers.id, Number.parseInt(id)))
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError('Driver', 'database update did not return updated record')
    }

    return this.mapToEntity(results[0])
  }

  async txUpdate(ctx: TransactionContext, id: string, data: UpdateDriverData): Promise<Driver> {
    const dbOrTx = unwrapTransactionContext(ctx)
    const updateValues: Partial<typeof drivers.$inferInsert> = {}

    if (data.name !== undefined) updateValues.nome = data.name
    if (data.cpf !== undefined) updateValues.cpf = data.cpf
    if (data.cnh !== undefined) updateValues.numCnh = data.cnh
    if (data.cnhCategory !== undefined) updateValues.cnh = data.cnhCategory
    if (data.cnhValidUntil !== undefined) updateValues.vencimentoCnh = data.cnhValidUntil
    if (data.phone !== undefined) updateValues.telefone = (data.phone ?? null) as string
    if (data.email !== undefined) updateValues.email = (data.email ?? null) as string
    if (data.status !== undefined) updateValues.status = data.status

    const results = await dbOrTx
      .update(drivers)
      .set(updateValues)
      .where(eq(drivers.id, Number.parseInt(id)))
      .returning()

    if (!results[0]) {
      throw new EntityCreationFailedError('Driver', 'database update did not return updated record')
    }

    return this.mapToEntity(results[0])
  }

  async delete(id: string): Promise<void> {
    // Soft delete: set status to Inativo (deletedAt column doesn't exist yet)
    await this.db
      .update(drivers)
      .set({ status: 'Inativo' })
      .where(eq(drivers.id, Number.parseInt(id)))
  }

  async txDelete(ctx: TransactionContext, id: string): Promise<void> {
    const dbOrTx = unwrapTransactionContext(ctx)
    // Soft delete: set status to Inativo (deletedAt column doesn't exist yet)
    await dbOrTx
      .update(drivers)
      .set({ status: 'Inativo' })
      .where(eq(drivers.id, Number.parseInt(id)))
  }

  private mapToEntity(row: typeof drivers.$inferSelect): Driver {
    const id = DriverIdSchema.parse(row.id.toString())
    const cpf = CPFSchema.parse(row.cpf)
    const cnh = CNHSchema.parse(row.numCnh)
    const cnhStatus = getCNHStatus(row.vencimentoCnh)

    return {
      id,
      name: row.nome,
      cpf,
      cnh,
      cnhCategory: CNHCategorySchema.parse(row.cnh),
      cnhValidUntil: row.vencimentoCnh,
      cnhStatus,
      phone: row.telefone === 'N/A' ? undefined : row.telefone,
      email: row.email.includes('@alfa.temp') ? undefined : row.email,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: undefined, // Column doesn't exist yet
    }
  }
}
