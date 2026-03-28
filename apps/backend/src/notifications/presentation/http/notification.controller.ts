import { Elysia, t } from 'elysia'
import { SSE_HEARTBEAT_INTERVAL_MS } from '@/shared/domain/constants/time'
import { assertAuthenticatedUser } from '@/shared/infra/helpers/assert-authenticated-user'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { notificationPlugin } from '../../infra/notification.plugin'
import { getGlobalSSEManager } from '../../infra/sse-connection-manager'

export const notificationsController = new Elysia({ prefix: '/notifications' })
  .use(notificationPlugin)
  .use(authPlugin)

  .get(
    '/',
    async ({ notifications, user, query }) => {
      assertAuthenticatedUser(user)
      const result = await notifications.useCases.listNotifications.execute({
        userId: user.id,
        limit: query.limit,
        offset: query.offset,
        unreadOnly: query.unread_only,
      })

      return { success: true, data: result.notifications, total: result.total }
    },
    {
      requireAuth: true,
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        unread_only: t.Optional(t.BooleanString()),
      }),
      detail: {
        tags: ['Notifications'],
        summary: 'List user notifications',
      },
    }
  )

  .get(
    '/unread-count',
    async ({ notifications, user }) => {
      assertAuthenticatedUser(user)
      const count = await notifications.useCases.getUnreadCount.execute(user.id)

      return { success: true, data: { count } }
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Notifications'],
        summary: 'Get unread notification count',
      },
    }
  )

  .patch(
    '/:id/read',
    async ({ notifications, user, params }) => {
      assertAuthenticatedUser(user)
      await notifications.useCases.markAsRead.execute({
        userId: user.id,
        notificationId: params.id,
      })

      return { success: true }
    },
    {
      requireAuth: true,
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Notifications'],
        summary: 'Mark notification as read',
      },
    }
  )

  .patch(
    '/read-all',
    async ({ notifications, user }) => {
      assertAuthenticatedUser(user)
      const count = await notifications.useCases.markAllAsRead.execute(user.id)

      return { success: true, data: { count } }
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Notifications'],
        summary: 'Mark all notifications as read',
      },
    }
  )

  .get(
    '/stream',
    async ({ user, set }) => {
      assertAuthenticatedUser(user)
      const userId = user.id
      const sseManager = getGlobalSSEManager()

      set.headers['content-type'] = 'text/event-stream'
      set.headers['cache-control'] = 'no-cache'
      set.headers['connection'] = 'keep-alive'

      let heartbeat: ReturnType<typeof setInterval> | null = null
      let sendFn: ((data: string) => void) | null = null

      return new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder()

          sendFn = (data: string) => {
            try {
              controller.enqueue(encoder.encode(`data: ${data}\n\n`))
            } catch {
              // Stream closed, will be cleaned up in cancel()
            }
          }

          sendFn(JSON.stringify({ type: 'connected' }))
          sseManager.addConnection(userId, sendFn)

          heartbeat = setInterval(() => {
            try {
              controller.enqueue(encoder.encode(': heartbeat\n\n'))
              if (sendFn) sseManager.markActivity(userId, sendFn)
            } catch {
              // Stream closed
            }
          }, SSE_HEARTBEAT_INTERVAL_MS)
        },
        cancel() {
          if (heartbeat) clearInterval(heartbeat)
          if (sendFn) sseManager.removeConnection(userId, sendFn)
        },
      })
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Notifications'],
        summary: 'SSE stream for real-time notifications',
      },
    }
  )
