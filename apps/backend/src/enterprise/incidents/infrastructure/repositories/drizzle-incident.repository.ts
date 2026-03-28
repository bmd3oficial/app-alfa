import { desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import type { TransactionContext } from '@/shared/domain/unit-of-work'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { unwrapTransactionContext } from '@/shared/infra/database/drizzle-unit-of-work'
import { incidents } from '@/shared/infra/database/schema/incidents'
import type {
  CreateIncidentInput,
  Incident,
  UpdateIncidentInput,
} from '../../domain/incident.entity'
import type { IncidentRepository, ListIncidentsOptions } from '../../domain/incident.repository'

export class DrizzleIncidentRepository implements IncidentRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<Incident | null> {
    const result = await this.db.select().from(incidents).where(eq(incidents.id, id)).limit(1)

    return (result[0] as Incident | undefined) ?? null
  }

  async findAll(options?: ListIncidentsOptions): Promise<Incident[]> {
    let query = this.db.select().from(incidents).orderBy(desc(incidents.createdAt)).$dynamic()

    if (options?.search) {
      const searchTerm = `%${options.search}%`
      query = query.where(
        or(
          ilike(incidents.incidentType, searchTerm),
          ilike(incidents.driver, searchTerm),
          ilike(incidents.location, searchTerm),
          ilike(sql`${incidents.status}::text`, searchTerm),
          ilike(incidents.description, searchTerm)
        )
      )
    }

    if (options?.limit) {
      query = query.limit(options.limit)
    }

    if (options?.offset) {
      query = query.offset(options.offset)
    }

    return query as Promise<Incident[]>
  }

  async create(input: CreateIncidentInput): Promise<Incident> {
    const result = await this.db
      .insert(incidents)
      .values({
        incidentType: input.incidentType,
        customIncidentType: input.customIncidentType ?? null,
        driver: input.driver,
        location: input.location,
        cidade: input.cidade ?? null,
        cep: input.cep ?? null,
        estado: input.estado ?? null,
        date: input.date,
        time: input.time,
        status: input.status ?? 'Pendente',
        description: input.description ?? null,
        value: input.value ?? null,
        userId: input.userId,
      })
      .returning()

    const incident = result[0]
    if (!incident) {
      throw new EntityCreationFailedError(
        'Incident',
        'database insert did not return created record'
      )
    }
    return incident as Incident
  }

  async update(id: number, input: UpdateIncidentInput): Promise<Incident | null> {
    const updateData: Record<string, unknown> = {}
    if (input.incidentType !== undefined) updateData.incidentType = input.incidentType
    if (input.customIncidentType !== undefined)
      updateData.customIncidentType = input.customIncidentType
    if (input.driver !== undefined) updateData.driver = input.driver
    if (input.location !== undefined) updateData.location = input.location
    if (input.cidade !== undefined) updateData.cidade = input.cidade
    if (input.cep !== undefined) updateData.cep = input.cep
    if (input.estado !== undefined) updateData.estado = input.estado
    if (input.date !== undefined) updateData.date = input.date
    if (input.time !== undefined) updateData.time = input.time
    if (input.status !== undefined) updateData.status = input.status
    if (input.description !== undefined) updateData.description = input.description
    if (input.value !== undefined) updateData.value = input.value

    if (Object.keys(updateData).length === 0) {
      return this.findById(id)
    }

    const result = await this.db
      .update(incidents)
      .set(updateData)
      .where(eq(incidents.id, id))
      .returning()

    return (result[0] as Incident | undefined) ?? null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.delete(incidents).where(eq(incidents.id, id)).returning()

    return result.length > 0
  }

  async deleteByIds(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0
    const result = await this.db.delete(incidents).where(inArray(incidents.id, ids)).returning()
    return result.length
  }

  // Transactional variants

  async txFindById(ctx: TransactionContext, id: number): Promise<Incident | null> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.select().from(incidents).where(eq(incidents.id, id)).limit(1)

    return (result[0] as Incident | undefined) ?? null
  }

  async txCreate(ctx: TransactionContext, input: CreateIncidentInput): Promise<Incident> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx
      .insert(incidents)
      .values({
        incidentType: input.incidentType,
        customIncidentType: input.customIncidentType ?? null,
        driver: input.driver,
        location: input.location,
        cidade: input.cidade ?? null,
        cep: input.cep ?? null,
        estado: input.estado ?? null,
        date: input.date,
        time: input.time,
        status: input.status ?? 'Pendente',
        description: input.description ?? null,
        value: input.value ?? null,
        userId: input.userId,
      })
      .returning()

    const incident = result[0]
    if (!incident) {
      throw new EntityCreationFailedError(
        'Incident',
        'database insert did not return created record'
      )
    }
    return incident as Incident
  }

  async txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateIncidentInput
  ): Promise<Incident | null> {
    const tx = unwrapTransactionContext(ctx)
    const updateData: Record<string, unknown> = {}
    if (input.incidentType !== undefined) updateData.incidentType = input.incidentType
    if (input.customIncidentType !== undefined)
      updateData.customIncidentType = input.customIncidentType
    if (input.driver !== undefined) updateData.driver = input.driver
    if (input.location !== undefined) updateData.location = input.location
    if (input.cidade !== undefined) updateData.cidade = input.cidade
    if (input.cep !== undefined) updateData.cep = input.cep
    if (input.estado !== undefined) updateData.estado = input.estado
    if (input.date !== undefined) updateData.date = input.date
    if (input.time !== undefined) updateData.time = input.time
    if (input.status !== undefined) updateData.status = input.status
    if (input.description !== undefined) updateData.description = input.description
    if (input.value !== undefined) updateData.value = input.value

    if (Object.keys(updateData).length === 0) {
      return this.txFindById(ctx, id)
    }

    const result = await tx
      .update(incidents)
      .set(updateData)
      .where(eq(incidents.id, id))
      .returning()

    return (result[0] as Incident | undefined) ?? null
  }

  async txDelete(ctx: TransactionContext, id: number): Promise<boolean> {
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.delete(incidents).where(eq(incidents.id, id)).returning()

    return result.length > 0
  }

  async txDeleteByIds(ctx: TransactionContext, ids: number[]): Promise<number> {
    if (ids.length === 0) return 0
    const tx = unwrapTransactionContext(ctx)
    const result = await tx.delete(incidents).where(inArray(incidents.id, ids)).returning()
    return result.length
  }
}
