import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import { fileStoragePlugin } from '@/shared/infra/plugins/file-storage.plugin'
import { createContractsDependencies } from './contracts.factory'

/**
 * Elysia plugin that provides all Contracts Bounded Context dependencies.
 */
export const contractsPlugin = new Elysia({ name: 'contracts-plugin' })
  .use(databasePlugin)
  .use(fileStoragePlugin)
  .use(eventBusPlugin)
  .derive({ as: 'scoped' }, ({ db, fileStorage, eventBus }) => {
    return { contracts: createContractsDependencies(db, fileStorage, eventBus) }
  })
