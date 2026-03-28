import { count, desc, eq } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import { clients } from '@/shared/infra/database/schema/clients'
import {
  dashboardClientLocations,
  dashboardWasteTypes,
} from '@/shared/infra/database/schema/system'
import type {
  ClientLocation,
  CreateDashboardClientLocationInput,
  CreateWasteTypeInput,
  DashboardClientLocation,
  DashboardRepository,
  UpdateDashboardClientLocationInput,
  UpdateWasteTypeInput,
  WasteType,
} from '../../domain/dashboard.repository'

export class DrizzleDashboardRepository implements DashboardRepository {
  constructor(private readonly db: Database) {}

  async listClientLocations(): Promise<ClientLocation[]> {
    const rows = await this.db
      .select({
        state: clients.estado,
        city: clients.cidade,
        client_count: count(),
      })
      .from(clients)
      .groupBy(clients.estado, clients.cidade)
      .orderBy(desc(count()))

    return rows.filter((r) => r.state !== null || r.city !== null)
  }

  async listWasteTypes(options: {
    limit: number
    offset: number
  }): Promise<{ data: WasteType[]; total: number }> {
    const [data, totalResult] = await Promise.all([
      this.db
        .select({
          id: dashboardWasteTypes.id,
          name: dashboardWasteTypes.name,
          quantityTons: dashboardWasteTypes.quantityTons,
          collectionDate: dashboardWasteTypes.collectionDate,
          location: dashboardWasteTypes.location,
          clientName: dashboardWasteTypes.clientName,
          colorCode: dashboardWasteTypes.colorCode,
          observations: dashboardWasteTypes.observations,
          userId: dashboardWasteTypes.userId,
          createdAt: dashboardWasteTypes.createdAt,
          updatedAt: dashboardWasteTypes.updatedAt,
        })
        .from(dashboardWasteTypes)
        .orderBy(desc(dashboardWasteTypes.collectionDate))
        .limit(options.limit)
        .offset(options.offset),
      this.db.select({ count: count() }).from(dashboardWasteTypes),
    ])

    return { data, total: totalResult[0]?.count ?? 0 }
  }

  // Dashboard Client Locations CRUD

  async listDashboardClientLocations(): Promise<DashboardClientLocation[]> {
    return this.db
      .select()
      .from(dashboardClientLocations)
      .orderBy(desc(dashboardClientLocations.createdAt))
  }

  async createDashboardClientLocation(
    input: CreateDashboardClientLocationInput
  ): Promise<DashboardClientLocation> {
    const rows = await this.db
      .insert(dashboardClientLocations)
      .values({
        state: input.state,
        city: input.city,
        clientCount: input.clientCount ?? 0,
        observations: input.observations ?? null,
        userId: input.userId,
      })
      .returning()

    return rows[0]!
  }

  async updateDashboardClientLocation(
    id: number,
    input: UpdateDashboardClientLocationInput
  ): Promise<DashboardClientLocation | null> {
    const values: Record<string, unknown> = {}
    if (input.state !== undefined) values.state = input.state
    if (input.city !== undefined) values.city = input.city
    if (input.clientCount !== undefined) values.clientCount = input.clientCount
    if (input.observations !== undefined) values.observations = input.observations

    if (Object.keys(values).length === 0) {
      const [existing] = await this.db
        .select()
        .from(dashboardClientLocations)
        .where(eq(dashboardClientLocations.id, id))
        .limit(1)
      return existing ?? null
    }

    const [row] = await this.db
      .update(dashboardClientLocations)
      .set(values)
      .where(eq(dashboardClientLocations.id, id))
      .returning()

    return row ?? null
  }

  async deleteDashboardClientLocation(id: number): Promise<boolean> {
    const [row] = await this.db
      .delete(dashboardClientLocations)
      .where(eq(dashboardClientLocations.id, id))
      .returning({ id: dashboardClientLocations.id })

    return !!row
  }

  // Waste Types CRUD

  async createWasteType(input: CreateWasteTypeInput): Promise<WasteType> {
    const rows = await this.db
      .insert(dashboardWasteTypes)
      .values({
        name: input.name,
        quantityTons: input.quantityTons,
        collectionDate: new Date(input.collectionDate),
        location: input.location,
        clientName: input.clientName,
        colorCode: input.colorCode ?? null,
        observations: input.observations ?? null,
        userId: input.userId,
      })
      .returning()

    return rows[0]!
  }

  async updateWasteType(
    id: number,
    input: UpdateWasteTypeInput
  ): Promise<WasteType | null> {
    const values: Record<string, unknown> = {}
    if (input.name !== undefined) values.name = input.name
    if (input.quantityTons !== undefined) values.quantityTons = input.quantityTons
    if (input.collectionDate !== undefined)
      values.collectionDate = new Date(input.collectionDate)
    if (input.location !== undefined) values.location = input.location
    if (input.clientName !== undefined) values.clientName = input.clientName
    if (input.colorCode !== undefined) values.colorCode = input.colorCode
    if (input.observations !== undefined) values.observations = input.observations

    if (Object.keys(values).length === 0) {
      const [existing] = await this.db
        .select()
        .from(dashboardWasteTypes)
        .where(eq(dashboardWasteTypes.id, id))
        .limit(1)
      return existing ?? null
    }

    const [row] = await this.db
      .update(dashboardWasteTypes)
      .set(values)
      .where(eq(dashboardWasteTypes.id, id))
      .returning()

    return row ?? null
  }

  async deleteWasteType(id: number): Promise<boolean> {
    const [row] = await this.db
      .delete(dashboardWasteTypes)
      .where(eq(dashboardWasteTypes.id, id))
      .returning({ id: dashboardWasteTypes.id })

    return !!row
  }
}
