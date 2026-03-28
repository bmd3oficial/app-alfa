import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { createLogsDependencies } from './logs.factory'

/**
 * Elysia plugin that provides Logs dependencies to request context.
 */
export const logsPlugin = new Elysia({ name: 'logs-plugin' })
  .use(databasePlugin)
  .derive({ as: 'scoped' }, ({ db }) => ({
    logs: createLogsDependencies(db),
  }))
