import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { createNotificationDependencies } from './notification.factory'

export const notificationPlugin = new Elysia({ name: 'notification-plugin' })
  .use(databasePlugin)
  .derive({ as: 'scoped' }, ({ db }) => ({
    notifications: createNotificationDependencies(db),
  }))
