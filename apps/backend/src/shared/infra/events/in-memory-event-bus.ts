import type { DomainEvent } from '@/shared/domain/events/domain-event'
import type { EventBus, EventHandler } from '@/shared/domain/events/event-bus'
import { createContextLogger } from '@/shared/infra/logging/logger'
import {
  eventBusEventsFailed,
  eventBusEventsPublished,
} from '@/shared/infra/metrics/metrics-registry'

const log = createContextLogger('InMemoryEventBus')

export class InMemoryEventBus implements EventBus {
  private handlers: Map<string, Set<EventHandler>> = new Map()

  async publish(event: DomainEvent): Promise<void> {
    const eventHandlers = this.handlers.get(event.eventName)
    if (!eventHandlers) return

    const promises = Array.from(eventHandlers).map((handler) => handler(event))
    const results = await Promise.allSettled(promises)

    let failed = false
    for (const result of results) {
      if (result.status === 'rejected') {
        failed = true
        log.error(
          {
            eventName: event.eventName,
            err: result.reason instanceof Error ? result.reason : new Error(String(result.reason)),
          },
          'Handler failed for event'
        )
      }
    }

    if (failed) {
      eventBusEventsFailed.inc({ event_type: event.eventName })
    } else {
      eventBusEventsPublished.inc({ event_type: event.eventName })
    }
  }

  async publishAll(events: DomainEvent[]): Promise<void> {
    for (const event of events) {
      await this.publish(event)
    }
  }

  /**
   * Subscribe a handler to a specific event type.
   *
   * @remarks
   * The handler is stored as EventHandler<DomainEvent> internally.
   * TypeScript's contravariance for function parameters prevents direct assignment,
   * but this is safe at runtime because:
   * 1. Handlers are only called with events matching their registered eventName
   * 2. The dispatcher ensures type correctness by event name matching
   * 3. This is a standard pattern in event-driven systems (e.g., Node.js EventEmitter)
   *
   * @see https://www.typescriptlang.org/docs/handbook/2/generics.html#variance-annotations
   */
  subscribe<T extends DomainEvent>(eventName: string, handler: EventHandler<T>): void {
    const handlers = this.handlers.get(eventName) ?? new Set<EventHandler>()
    // SAFETY: Handler is only invoked with events matching eventName.
    // The cast is required due to TypeScript's function parameter contravariance.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    handlers.add(handler as unknown as EventHandler)
    this.handlers.set(eventName, handlers)
  }

  unsubscribe(eventName: string, handler: EventHandler): void {
    const handlers = this.handlers.get(eventName)
    if (handlers) {
      handlers.delete(handler)
    }
  }
}
