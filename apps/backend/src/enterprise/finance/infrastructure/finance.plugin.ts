import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import { fileStoragePlugin } from '@/shared/infra/plugins/file-storage.plugin'
import { createFinanceDependencies } from './finance.factory'

export const financePlugin = new Elysia({ name: 'finance-plugin' })
  .use(databasePlugin)
  .use(eventBusPlugin)
  .use(fileStoragePlugin)
  .derive({ as: 'scoped' }, ({ db, eventBus, fileStorage }) => {
    if (!eventBus) {
      throw new Error('EventBus not available in context')
    }
    return { finance: createFinanceDependencies(db, eventBus, fileStorage) }
  })
