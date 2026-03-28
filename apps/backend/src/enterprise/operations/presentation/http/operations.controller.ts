import { sql } from 'drizzle-orm'
import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import type { OperationStatus } from '../../domain/operation.entity'
import { operationsPlugin } from '../../infrastructure/operations.plugin'

const OperationStatusEnum = t.Union([
  t.Literal('Planejada'),
  t.Literal('Em Andamento'),
  t.Literal('Concluída'),
  t.Literal('Cancelada'),
])

export const operationsController = new Elysia({ prefix: '/operations' })
  .use(operationsPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/',
    async ({ operations, query }) => {
      const result = await operations.useCases.listOperations.execute({
        limit: query.limit,
        offset: query.offset ?? query.skip ?? 0,
        status: query.status as OperationStatus | undefined,
        search: query.search,
        driverId: query.driverId,
        vehicleId: query.vehicleId,
        clientId: query.clientId,
        contractId: query.contractId,
      })

      return { success: true, data: result.operations, total: result.total }
    },
    {
      requireAuth: true,
      requirePermission: ['view_operations'],
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 10000 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        status: t.Optional(OperationStatusEnum),
        search: t.Optional(t.String()),
        driverId: t.Optional(t.Numeric()),
        vehicleId: t.Optional(t.Numeric()),
        clientId: t.Optional(t.Numeric()),
        contractId: t.Optional(t.Numeric()),
      }),
      detail: {
        tags: ['Operations'],
        summary: 'List all operations',
        description:
          'Returns a paginated list of operations with optional filters by status, driver, vehicle, client, or contract',
      },
    }
  )

  .get(
    '/:id',
    async ({ operations, params }) => {
      const result = await operations.useCases.getOperation.execute({
        operationId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_operations'],
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        tags: ['Operations'],
        summary: 'Get operation by ID',
        description: 'Returns a single operation by its ID',
      },
    }
  )

  .post(
    '/',
    async ({ operations, body }) => {
      const result = await operations.useCases.createOperation.execute({
        title: body.title,
        description: body.description,
        plannedDate: new Date(body.plannedDate),
        driverId: body.driverId,
        vehicleId: body.vehicleId,
        clientId: body.clientId,
        contractId: body.contractId,
        route: body.route,
        origin: body.origin,
        destination: body.destination,
        notes: body.notes,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_operations'],
      body: t.Object({
        title: t.String({ minLength: 1 }),
        description: t.Optional(t.Nullable(t.String())),
        plannedDate: t.String({ format: 'date-time' }),
        driverId: t.Optional(t.Nullable(t.Number())),
        vehicleId: t.Optional(t.Nullable(t.Number())),
        clientId: t.Optional(t.Nullable(t.Number())),
        contractId: t.Optional(t.Nullable(t.Number())),
        route: t.Optional(t.Nullable(t.String())),
        origin: t.Optional(t.Nullable(t.String())),
        destination: t.Optional(t.Nullable(t.String())),
        notes: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Operations'],
        summary: 'Create a new operation',
        description: 'Creates a new operation in Planejada status',
      },
    }
  )

  .put(
    '/:id',
    async ({ operations, params, body }) => {
      const result = await operations.useCases.updateOperation.execute({
        operationId: Number(params.id),
        data: {
          title: body.title,
          description: body.description,
          plannedDate: body.plannedDate ? new Date(body.plannedDate) : undefined,
          driverId: body.driverId,
          vehicleId: body.vehicleId,
          clientId: body.clientId,
          contractId: body.contractId,
          route: body.route,
          origin: body.origin,
          destination: body.destination,
          notes: body.notes,
        },
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_operations'],
      params: t.Object({
        id: t.String(),
      }),
      body: t.Object({
        title: t.Optional(t.String({ minLength: 1 })),
        description: t.Optional(t.Nullable(t.String())),
        plannedDate: t.Optional(t.String({ format: 'date-time' })),
        driverId: t.Optional(t.Nullable(t.Number())),
        vehicleId: t.Optional(t.Nullable(t.Number())),
        clientId: t.Optional(t.Nullable(t.Number())),
        contractId: t.Optional(t.Nullable(t.Number())),
        route: t.Optional(t.Nullable(t.String())),
        origin: t.Optional(t.Nullable(t.String())),
        destination: t.Optional(t.Nullable(t.String())),
        notes: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Operations'],
        summary: 'Update an operation',
        description: 'Updates operation fields (does not change status)',
      },
    }
  )

  .post(
    '/:id/start',
    async ({ operations, params }) => {
      const result = await operations.useCases.startOperation.execute({
        operationId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_operations'],
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        tags: ['Operations'],
        summary: 'Start an operation',
        description: 'Transitions operation from Planejada to Em Andamento',
      },
    }
  )

  .post(
    '/:id/complete',
    async ({ operations, params }) => {
      const result = await operations.useCases.completeOperation.execute({
        operationId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_operations'],
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        tags: ['Operations'],
        summary: 'Complete an operation',
        description: 'Transitions operation from Em Andamento to Concluída',
      },
    }
  )

  .post(
    '/:id/cancel',
    async ({ operations, params, body }) => {
      const result = await operations.useCases.cancelOperation.execute({
        operationId: Number(params.id),
        reason: body?.reason,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_operations'],
      params: t.Object({
        id: t.String(),
      }),
      body: t.Optional(
        t.Object({
          reason: t.Optional(t.Nullable(t.String())),
        })
      ),
      detail: {
        tags: ['Operations'],
        summary: 'Cancel an operation',
        description: 'Transitions operation from Planejada or Em Andamento to Cancelada',
      },
    }
  )

  .delete(
    '/:id',
    async ({ operations, params }) => {
      await operations.useCases.deleteOperation.execute({
        operationId: Number(params.id),
      })

      return { success: true, message: 'Operation deleted successfully' }
    },
    {
      requireAuth: true,
      requirePermission: ['create_operations'],
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        tags: ['Operations'],
        summary: 'Delete an operation',
        description: 'Permanently deletes an operation',
      },
    }
  )

  // =====================================
  // HEALTH CHECK
  // =====================================

  .get(
    '/health',
    async ({ db }) => {
      const checks: Record<string, string> = {}
      let status: 'ok' | 'error' = 'ok'

      try {
        const result = await db.execute(sql`
          SELECT
            (SELECT count(*) FROM operations) AS operations_count
        `)
        const row = result[0] as Record<string, unknown> | undefined
        checks.database = 'ok'
        checks.operations = String(row?.operations_count ?? 0)
      } catch {
        checks.database = 'error'
        status = 'error'
      }

      return {
        status,
        service: 'operations',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        tables: checks,
      }
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Operations - Health'],
        summary: 'Operations BC health check',
        description:
          'Returns health status of the Operations bounded context including database connectivity',
      },
    }
  )
