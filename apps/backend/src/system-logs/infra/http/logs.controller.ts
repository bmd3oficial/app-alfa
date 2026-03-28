import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { logsPlugin } from '../logs.plugin'

export const logsController = new Elysia({ prefix: '/logs' })
  .use(logsPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/',
    async ({ logs, query }) => {
      const fromDate = query.from ?? query.start_date
      const toDate = query.to ?? query.end_date
      const result = await logs.useCases.listActivityLogs.execute({
        limit: query.limit,
        offset: query.offset ?? query.skip ?? 0,
        entity: query.entity,
        action: query.action,
        entityId: query.entity_id,
        from: fromDate,
        to: toDate,
      })

      return { success: true, data: result.logs, total: result.total }
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs'],
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        entity: t.Optional(t.String()),
        action: t.Optional(t.String()),
        entity_id: t.Optional(t.String()),
        from: t.Optional(t.String({ format: 'date-time' })),
        to: t.Optional(t.String({ format: 'date-time' })),
        start_date: t.Optional(t.String({ format: 'date-time' })),
        end_date: t.Optional(t.String({ format: 'date-time' })),
      }),
      detail: {
        tags: ['Logs'],
        summary: 'List activity logs',
        description:
          'Returns a paginated list of activity logs with optional filters for entity, action, entity_id, and date range',
      },
    }
  )

  .get(
    '/filters',
    async ({ logs }) => {
      const result = await logs.useCases.getLogFilters.execute()

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs'],
      detail: {
        tags: ['Logs'],
        summary: 'Get log filter options',
        description: 'Returns distinct entity types and actions available for filtering',
      },
    }
  )

  .get(
    '/export',
    async ({ logs, query, set }) => {
      const fromDate = query.from ?? query.start_date
      const toDate = query.to ?? query.end_date
      const result = await logs.useCases.exportActivityLogs.execute({
        format: query.format ?? 'csv',
        entity: query.entity,
        action: query.action,
        entityId: query.entity_id,
        from: fromDate,
        to: toDate,
      })

      set.headers['Content-Type'] = result.contentType
      set.headers['Content-Disposition'] = `attachment; filename="${result.filename}"`

      return result.content
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs', 'export_logs'],
      query: t.Object({
        format: t.Optional(t.Union([t.Literal('csv'), t.Literal('json')])),
        entity: t.Optional(t.String()),
        action: t.Optional(t.String()),
        entity_id: t.Optional(t.String()),
        from: t.Optional(t.String({ format: 'date-time' })),
        to: t.Optional(t.String({ format: 'date-time' })),
        start_date: t.Optional(t.String({ format: 'date-time' })),
        end_date: t.Optional(t.String({ format: 'date-time' })),
      }),
      detail: {
        tags: ['Logs'],
        summary: 'Export activity logs',
        description: 'Export activity logs to CSV or JSON format with optional filters',
      },
    }
  )

  .get(
    '/entity/:entity',
    async ({ logs, params, query }) => {
      const fromDate = query.from ?? query.start_date
      const toDate = query.to ?? query.end_date
      const result = await logs.useCases.listActivityLogs.execute({
        limit: query.limit,
        offset: query.offset ?? query.skip ?? 0,
        entity: params.entity,
        action: query.action,
        from: fromDate,
        to: toDate,
      })

      return { success: true, data: result.logs, total: result.total }
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs'],
      params: t.Object({
        entity: t.String(),
      }),
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        action: t.Optional(t.String()),
        from: t.Optional(t.String({ format: 'date-time' })),
        to: t.Optional(t.String({ format: 'date-time' })),
        start_date: t.Optional(t.String({ format: 'date-time' })),
        end_date: t.Optional(t.String({ format: 'date-time' })),
      }),
      detail: {
        tags: ['Logs'],
        summary: 'List logs by entity type',
        description: 'Returns activity logs filtered by entity type (e.g., user, client, contract)',
      },
    }
  )

  .get(
    '/entity/:entity/:entityId',
    async ({ logs, params, query }) => {
      const fromDate = query.from ?? query.start_date
      const toDate = query.to ?? query.end_date
      const result = await logs.useCases.listActivityLogs.execute({
        limit: query.limit,
        offset: query.offset ?? query.skip ?? 0,
        entity: params.entity,
        entityId: params.entityId,
        action: query.action,
        from: fromDate,
        to: toDate,
      })

      return { success: true, data: result.logs, total: result.total }
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs'],
      params: t.Object({
        entity: t.String(),
        entityId: t.String(),
      }),
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        action: t.Optional(t.String()),
        from: t.Optional(t.String({ format: 'date-time' })),
        to: t.Optional(t.String({ format: 'date-time' })),
        start_date: t.Optional(t.String({ format: 'date-time' })),
        end_date: t.Optional(t.String({ format: 'date-time' })),
      }),
      detail: {
        tags: ['Logs'],
        summary: 'List logs by entity type and ID',
        description: 'Returns activity logs filtered by entity type and specific entity ID',
      },
    }
  )
