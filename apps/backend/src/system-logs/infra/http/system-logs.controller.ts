import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { logsPlugin } from '../logs.plugin'

export const systemLogsController = new Elysia({ prefix: '/system/logs' })
  .use(logsPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/',
    async ({ logs, query }) => {
      const fromDate = query.from ?? query.start_date
      const toDate = query.to ?? query.end_date
      const result = await logs.useCases.listSystemLogs.execute({
        limit: query.limit,
        offset: query.offset ?? query.skip ?? 0,
        userId: query.user_id,
        action: query.action,
        module: query.module,
        entityType: query.entity_type,
        entityId: query.entity_id,
        from: fromDate ? new Date(fromDate) : undefined,
        to: toDate ? new Date(toDate) : undefined,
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
        user_id: t.Optional(t.String()),
        action: t.Optional(t.String()),
        module: t.Optional(t.String()),
        entity_type: t.Optional(t.String()),
        entity_id: t.Optional(t.Numeric()),
        from: t.Optional(t.String({ format: 'date-time' })),
        to: t.Optional(t.String({ format: 'date-time' })),
        start_date: t.Optional(t.String({ format: 'date-time' })),
        end_date: t.Optional(t.String({ format: 'date-time' })),
      }),
      detail: {
        tags: ['System Logs'],
        summary: 'List system logs',
        description:
          'Returns a paginated list of system logs with optional filters for user, action, module, entity, and date range',
      },
    }
  )

  .get(
    '/count',
    async ({ logs, query }) => {
      const fromDate = query.from ?? query.start_date
      const toDate = query.to ?? query.end_date
      const count = await logs.useCases.countSystemLogs.execute({
        userId: query.user_id,
        action: query.action,
        module: query.module,
        entityType: query.entity_type,
        entityId: query.entity_id,
        from: fromDate ? new Date(fromDate) : undefined,
        to: toDate ? new Date(toDate) : undefined,
      })

      return { success: true, data: { count } }
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs'],
      query: t.Object({
        user_id: t.Optional(t.String()),
        action: t.Optional(t.String()),
        module: t.Optional(t.String()),
        entity_type: t.Optional(t.String()),
        entity_id: t.Optional(t.Numeric()),
        from: t.Optional(t.String({ format: 'date-time' })),
        to: t.Optional(t.String({ format: 'date-time' })),
        start_date: t.Optional(t.String({ format: 'date-time' })),
        end_date: t.Optional(t.String({ format: 'date-time' })),
      }),
      detail: {
        tags: ['System Logs'],
        summary: 'Count system logs',
        description: 'Returns the count of system logs matching the specified filters',
      },
    }
  )

  .get(
    '/modules',
    async ({ logs }) => {
      const modules = await logs.useCases.getSystemLogModules.execute()

      return { success: true, data: modules }
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs'],
      detail: {
        tags: ['System Logs'],
        summary: 'List unique modules',
        description: 'Returns a list of distinct module names found in system logs',
      },
    }
  )

  .get(
    '/actions',
    async ({ logs }) => {
      const actions = await logs.useCases.getSystemLogActions.execute()

      return { success: true, data: actions }
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs'],
      detail: {
        tags: ['System Logs'],
        summary: 'List unique actions',
        description: 'Returns a list of distinct action names found in system logs',
      },
    }
  )

  .get(
    '/:id',
    async ({ logs, params }) => {
      const result = await logs.useCases.getSystemLog.execute({
        id: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_logs'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['System Logs'],
        summary: 'Get system log by ID',
        description: 'Returns a single system log entry by its ID',
      },
    }
  )

  .delete(
    '/cleanup',
    async ({ logs, query }) => {
      const result = await logs.useCases.cleanupSystemLogs.execute({
        daysToKeep: query.days_to_keep,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_logs'],
      query: t.Object({
        days_to_keep: t.Numeric({ minimum: 1 }),
      }),
      detail: {
        tags: ['System Logs'],
        summary: 'Cleanup old system logs',
        description: 'Deletes system logs older than the specified number of days',
      },
    }
  )

  .delete(
    '/:id',
    async ({ logs, params }) => {
      const result = await logs.useCases.deleteSystemLog.execute({
        id: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_logs'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['System Logs'],
        summary: 'Delete system log by ID',
        description: 'Deletes a single system log entry by its ID',
      },
    }
  )
