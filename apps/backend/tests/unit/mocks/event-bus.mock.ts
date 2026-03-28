import { mock } from 'bun:test'
import type { DomainEvent } from '@/shared/domain/events/domain-event'
import type { EventBus, EventHandler } from '@/shared/domain/events/event-bus'

/**
 * Creates a mock implementation of EventBus for unit testing.
 * Tracks all published events and subscriptions.
 */
export function createMockEventBus(): EventBus & {
  _reset: () => void
  _getPublishedEvents: () => DomainEvent[]
  _getSubscriptions: () => Map<string, EventHandler[]>
} {
  const publishedEvents: DomainEvent[] = []
  const subscriptions = new Map<string, EventHandler[]>()

  const mockEventBus: EventBus = {
    publish: mock(async (event: DomainEvent) => {
      publishedEvents.push(event)
    }),
    publishAll: mock(async (events: DomainEvent[]) => {
      publishedEvents.push(...events)
    }),
    subscribe: mock(<T extends DomainEvent>(eventName: string, handler: EventHandler<T>) => {
      const handlers = subscriptions.get(eventName) ?? []
      handlers.push(handler as EventHandler)
      subscriptions.set(eventName, handlers)
    }),
    unsubscribe: mock((eventName: string, handler: EventHandler) => {
      const handlers = subscriptions.get(eventName) ?? []
      const index = handlers.indexOf(handler)
      if (index > -1) {
        handlers.splice(index, 1)
      }
    }),
  }

  return {
    ...mockEventBus,
    _reset: () => {
      publishedEvents.length = 0
      subscriptions.clear()
      ;(mockEventBus.publish as ReturnType<typeof mock>).mockClear()
      ;(mockEventBus.publishAll as ReturnType<typeof mock>).mockClear()
      ;(mockEventBus.subscribe as ReturnType<typeof mock>).mockClear()
      ;(mockEventBus.unsubscribe as ReturnType<typeof mock>).mockClear()
    },
    _getPublishedEvents: () => [...publishedEvents],
    _getSubscriptions: () => new Map(subscriptions),
  }
}
