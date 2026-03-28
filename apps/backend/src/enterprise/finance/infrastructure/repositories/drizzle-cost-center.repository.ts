import { eq } from 'drizzle-orm'
import { EntityCreationFailedError } from '@/shared/errors/domain-error'
import type { Database } from '@/shared/infra/database/connection'
import { costCenters } from '@/shared/infra/database/schema/finance'
import type { CostCenter } from '../../domain/account.entity'
import type {
  CostCenterRepository,
  CreateCostCenterInput,
  UpdateCostCenterInput,
} from '../../domain/account.repository'

export class DrizzleCostCenterRepository implements CostCenterRepository {
  constructor(private readonly db: Database) {}

  async findById(id: number): Promise<CostCenter | null> {
    const result = await this.db.select().from(costCenters).where(eq(costCenters.id, id)).limit(1)

    return (result[0] as CostCenter | undefined) ?? null
  }

  async findByCode(code: string): Promise<CostCenter | null> {
    const result = await this.db
      .select()
      .from(costCenters)
      .where(eq(costCenters.code, code))
      .limit(1)

    return (result[0] as CostCenter | undefined) ?? null
  }

  async findAll(options?: {
    activeOnly?: boolean
    skip?: number
    limit?: number
  }): Promise<CostCenter[]> {
    let query = this.db.select().from(costCenters)

    if (options?.activeOnly) {
      query = query.where(eq(costCenters.isActive, true)) as typeof query
    }

    const limit = options?.limit ?? 100
    const offset = options?.skip ?? 0

    return query.limit(limit).offset(offset).orderBy(costCenters.name) as Promise<CostCenter[]>
  }

  async create(input: CreateCostCenterInput): Promise<CostCenter> {
    const result = await this.db
      .insert(costCenters)
      .values({
        code: input.code,
        name: input.name,
        description: input.description ?? null,
        isActive: input.isActive ?? true,
        budget: input.budget ?? null,
        manager: input.manager ?? null,
      })
      .returning()

    const costCenter = result[0]
    if (!costCenter) {
      throw new EntityCreationFailedError(
        'CostCenter',
        'database insert did not return created record'
      )
    }
    return costCenter as CostCenter
  }

  async update(id: number, input: UpdateCostCenterInput): Promise<CostCenter | null> {
    const result = await this.db
      .update(costCenters)
      .set(input)
      .where(eq(costCenters.id, id))
      .returning()

    return (result[0] as CostCenter | undefined) ?? null
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.delete(costCenters).where(eq(costCenters.id, id)).returning()

    return result.length > 0
  }
}
