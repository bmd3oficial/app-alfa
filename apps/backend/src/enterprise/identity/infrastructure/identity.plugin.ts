import { Elysia } from 'elysia'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import { createIdentityDependencies } from './identity.factory'

export const identityPlugin = new Elysia({ name: 'identity-plugin' })
  .use(databasePlugin)
  .use(eventBusPlugin)
  .derive({ as: 'scoped' }, ({ db, eventBus }) => {
    if (!eventBus) {
      throw new Error('EventBus not available in context')
    }
    return { identity: createIdentityDependencies(db, eventBus) }
  })
