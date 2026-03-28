import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import { createIncidentsDependencies } from './incidents.factory'

export const incidentsPlugin = new Elysia({ name: 'incidents-plugin' })
  .use(databasePlugin)
  .use(eventBusPlugin)
  .derive({ as: 'scoped' }, ({ db, eventBus }) => {
    if (!eventBus) {
      throw new Error('EventBus not available in context')
    }
    return { incidents: createIncidentsDependencies(db, eventBus) }
  })
