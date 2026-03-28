import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { createDashboardDependencies } from './system.factory'

export const dashboardPlugin = new Elysia({ name: 'dashboard-plugin' })
  .use(databasePlugin)
  .derive({ as: 'scoped' }, ({ db }) => ({
    dashboard: createDashboardDependencies(db),
  }))
