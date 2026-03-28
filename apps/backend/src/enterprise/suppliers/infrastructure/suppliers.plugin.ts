import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import { fileStoragePlugin } from '@/shared/infra/plugins/file-storage.plugin'
import { createSuppliersDependencies } from './suppliers.factory'

/**
 * Elysia plugin that provides Suppliers dependencies to request context.
 */
export const suppliersPlugin = new Elysia({ name: 'suppliers-plugin' })
  .use(databasePlugin)
  .use(fileStoragePlugin)
  .use(eventBusPlugin)
  .derive({ as: 'scoped' }, ({ db, fileStorage, eventBus }) => ({
    suppliers: createSuppliersDependencies(db, fileStorage, eventBus),
  }))
