import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import { fileStoragePlugin } from '@/shared/infra/plugins/file-storage.plugin'
import { createMeasurementsDependencies } from './measurements.factory'

/**
 * Elysia plugin that provides measurements bounded context dependencies.
 * Injects repository and use cases into the request context via derive.
 */
export const measurementsPlugin = new Elysia({ name: 'measurements-plugin' })
  .use(databasePlugin)
  .use(eventBusPlugin)
  .use(fileStoragePlugin)
  .derive({ as: 'scoped' }, ({ db, eventBus, fileStorage }) => {
    if (!eventBus) {
      throw new Error('EventBus not available in context')
    }
    return { measurements: createMeasurementsDependencies(db, eventBus, fileStorage) }
  })
