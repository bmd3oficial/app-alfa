import type { DomainEvent } from './domain-event'

export type EventHandler<T extends DomainEvent = DomainEvent> = (event: T) => Promise<void>

export interface EventBus {
  publish(event: DomainEvent): Promise<void>
  publishAll(events: DomainEvent[]): Promise<void>
  subscribe<T extends DomainEvent>(eventName: string, handler: EventHandler<T>): void
  unsubscribe(eventName: string, handler: EventHandler): void
}

export interface MessageBroker extends EventBus {
  connect(): Promise<void>
  disconnect(): Promise<void>
}
