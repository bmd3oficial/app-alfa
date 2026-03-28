import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import { fileStoragePlugin } from '@/shared/infra/plugins/file-storage.plugin'
import { createFleetDependencies } from './fleet.factory'

export const fleetPlugin = new Elysia({ name: 'fleet-plugin' })
  .use(databasePlugin)
  .use(fileStoragePlugin)
  .use(eventBusPlugin)
  .derive({ as: 'scoped' }, ({ db, eventBus, fileStorage }) => ({
    fleet: createFleetDependencies(db, eventBus, fileStorage),
  }))
