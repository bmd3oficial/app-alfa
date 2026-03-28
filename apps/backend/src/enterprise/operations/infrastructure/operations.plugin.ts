import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import { createOperationsDependencies } from './operations.factory'

export const operationsPlugin = new Elysia({ name: 'operations-plugin' })
  .use(databasePlugin)
  .use(eventBusPlugin)
  .derive({ as: 'scoped' }, ({ db, eventBus }) => {
    if (!eventBus) {
      throw new Error('EventBus not available in context')
    }
    return { operations: createOperationsDependencies(db, eventBus) }
  })
