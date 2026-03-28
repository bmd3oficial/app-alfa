import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import { fileStoragePlugin } from '@/shared/infra/plugins/file-storage.plugin'
import { createClientsDependencies } from './clients.factory'

/**
 * Elysia plugin that provides all Clients Bounded Context dependencies.
 */
export const clientsPlugin = new Elysia({ name: 'clients-plugin' })
  .use(databasePlugin)
  .use(fileStoragePlugin)
  .use(eventBusPlugin)
  .derive({ as: 'scoped' }, ({ db, fileStorage, eventBus }) => {
    return { clients: createClientsDependencies(db, fileStorage, eventBus) }
  })
