import { Elysia } from 'elysia'
import type { EventBus, MessageBroker } from '@/shared/domain/events/event-bus'

let globalEventBus: EventBus | MessageBroker | null = null

/**
 * Set the global EventBus instance
 * MUST be called from index.ts BEFORE using the plugin
 */
export function setGlobalEventBus(eventBus: EventBus | MessageBroker) {
  globalEventBus = eventBus
}

/**
 * Get the global EventBus instance
 */
export function getGlobalEventBus(): EventBus | MessageBroker {
  if (!globalEventBus) {
    throw new Error('EventBus not initialized. Call setGlobalEventBus() first.')
  }
  return globalEventBus
}

export const eventBusPlugin = new Elysia({ name: 'event-bus-plugin' }).derive(
  { as: 'global' },
  (): { eventBus: EventBus } => {
    if (!globalEventBus) {
      throw new Error('EventBus not initialized. Call setGlobalEventBus() in index.ts')
    }
    return { eventBus: globalEventBus }
  }
)
