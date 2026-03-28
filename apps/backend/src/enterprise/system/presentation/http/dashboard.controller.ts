import { desc, sql } from 'drizzle-orm'
import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { db } from '@/shared/infra/database/connection'
import { deadLetterQueue } from '@/shared/infra/database/schema/system'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { dashboardPlugin } from '../../infrastructure/system.plugin'

export const dashboardController = new Elysia({ prefix: '/dashboard' })
  .use(dashboardPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  // =====================================
  // CLIENT LOCATIONS (aggregated from clients table)
  // =====================================

  .get(
    '/client-locations',
    async ({ dashboard }) => {
      const result = await dashboard.useCases.listClientLocations.execute()

      return {
        success: true,
        data: result.data,
        total: result.total,
      }
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Dashboard'],
        summary: 'List client locations',
        description:
          'Aggregates clients by state and city, returning the count of clients per location',
      },
    }
  )

  // =====================================
  // DASHBOARD CLIENT LOCATIONS CRUD
  // =====================================

  .get(
    '/client-locations/entries',
    async ({ dashboard }) => {
      const data = await dashboard.repository.listDashboardClientLocations()
      return { success: true, data }
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Dashboard'],
        summary: 'List dashboard client location entries',
        description: 'Returns all manually-managed client location entries',
      },
    }
  )

  .post(
    '/client-locations/entries',
    async ({ dashboard, body, user }) => {
      const data = await dashboard.repository.createDashboardClientLocation({
        state: body.state,
        city: body.city,
        clientCount: body.client_count,
        observations: body.observations,
        userId: user!.id,
      })
      return { success: true, data }
    },
    {
      requireAuth: true,
      body: t.Object({
        state: t.String({ minLength: 1 }),
        city: t.String({ minLength: 1 }),
        client_count: t.Optional(t.Number({ minimum: 0 })),
        observations: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Dashboard'],
        summary: 'Create a client location entry',
        description: 'Creates a new manually-managed client location entry',
      },
    }
  )

  .put(
    '/client-locations/entries/:id',
    async ({ dashboard, params, body }) => {
      const data = await dashboard.repository.updateDashboardClientLocation(
        Number(params.id),
        {
          state: body.state,
          city: body.city,
          clientCount: body.client_count,
          observations: body.observations,
        }
      )
      if (!data) {
        return { success: false, error: 'Client location not found' }
      }
      return { success: true, data }
    },
    {
      requireAuth: true,
      params: t.Object({ id: t.String() }),
      body: t.Object({
        state: t.Optional(t.String({ minLength: 1 })),
        city: t.Optional(t.String({ minLength: 1 })),
        client_count: t.Optional(t.Number({ minimum: 0 })),
        observations: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Dashboard'],
        summary: 'Update a client location entry',
        description: 'Updates a manually-managed client location entry',
      },
    }
  )

  .delete(
    '/client-locations/entries/:id',
    async ({ dashboard, params }) => {
      const deleted = await dashboard.repository.deleteDashboardClientLocation(
        Number(params.id)
      )
      if (!deleted) {
        return { success: false, error: 'Client location not found' }
      }
      return { success: true, message: 'Client location deleted successfully' }
    },
    {
      requireAuth: true,
      params: t.Object({ id: t.String() }),
      detail: {
        tags: ['Dashboard'],
        summary: 'Delete a client location entry',
        description: 'Deletes a manually-managed client location entry',
      },
    }
  )

  // =====================================
  // WASTE TYPES
  // =====================================

  .get(
    '/waste-types',
    async ({ dashboard, query }) => {
      const offset = query.skip ?? query.offset ?? 0
      const limit = query.limit ?? 50

      const result = await dashboard.useCases.listWasteTypes.execute({ limit, offset })

      return {
        success: true,
        data: result.data,
        total: result.total,
      }
    },
    {
      requireAuth: true,
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 10000 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
      }),
      detail: {
        tags: ['Dashboard'],
        summary: 'List waste types',
        description:
          'Returns a paginated list of waste types with collection details. Supports both skip and offset query params.',
      },
    }
  )

  .post(
    '/waste-types',
    async ({ dashboard, body, user }) => {
      const data = await dashboard.repository.createWasteType({
        name: body.name,
        quantityTons: body.quantity_tons,
        collectionDate: body.collection_date,
        location: body.location,
        clientName: body.client_name,
        colorCode: body.color_code,
        observations: body.observations,
        userId: user!.id,
      })
      return { success: true, data }
    },
    {
      requireAuth: true,
      body: t.Object({
        name: t.String({ minLength: 1 }),
        quantity_tons: t.String({ minLength: 1 }),
        collection_date: t.String(),
        location: t.String({ minLength: 1 }),
        client_name: t.String({ minLength: 1 }),
        color_code: t.Optional(t.Nullable(t.String())),
        observations: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Dashboard'],
        summary: 'Create a waste type entry',
        description: 'Creates a new waste type entry for the dashboard',
      },
    }
  )

  .put(
    '/waste-types/:id',
    async ({ dashboard, params, body }) => {
      const data = await dashboard.repository.updateWasteType(Number(params.id), {
        name: body.name,
        quantityTons: body.quantity_tons,
        collectionDate: body.collection_date,
        location: body.location,
        clientName: body.client_name,
        colorCode: body.color_code,
        observations: body.observations,
      })
      if (!data) {
        return { success: false, error: 'Waste type not found' }
      }
      return { success: true, data }
    },
    {
      requireAuth: true,
      params: t.Object({ id: t.String() }),
      body: t.Object({
        name: t.Optional(t.String({ minLength: 1 })),
        quantity_tons: t.Optional(t.String({ minLength: 1 })),
        collection_date: t.Optional(t.String()),
        location: t.Optional(t.String({ minLength: 1 })),
        client_name: t.Optional(t.String({ minLength: 1 })),
        color_code: t.Optional(t.Nullable(t.String())),
        observations: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Dashboard'],
        summary: 'Update a waste type entry',
        description: 'Updates an existing waste type entry',
      },
    }
  )

  .delete(
    '/waste-types/:id',
    async ({ dashboard, params }) => {
      const deleted = await dashboard.repository.deleteWasteType(Number(params.id))
      if (!deleted) {
        return { success: false, error: 'Waste type not found' }
      }
      return { success: true, message: 'Waste type deleted successfully' }
    },
    {
      requireAuth: true,
      params: t.Object({ id: t.String() }),
      detail: {
        tags: ['Dashboard'],
        summary: 'Delete a waste type entry',
        description: 'Deletes a waste type entry from the dashboard',
      },
    }
  )

  // =====================================
  // DEAD LETTER QUEUE
  // =====================================

  .get(
    '/dlq',
    async ({ query }) => {
      const limit = query.limit ?? 50
      const offset = query.offset ?? query.skip ?? 0

      const [events, countResult] = await Promise.all([
        db
          .select()
          .from(deadLetterQueue)
          .orderBy(desc(deadLetterQueue.failedAt))
          .limit(limit)
          .offset(offset),
        db.select({ count: sql<number>`count(*)::int` }).from(deadLetterQueue),
      ])

      return {
        success: true,
        data: events,
        total: countResult[0]?.count ?? 0,
      }
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs'],
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 10000 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
      }),
      detail: {
        tags: ['Dashboard'],
        summary: 'List dead letter queue events',
        description:
          'Returns paginated list of events in the dead letter queue for admin visibility',
      },
    }
  )
