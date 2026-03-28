/**
 * Represents a domain event in the event-driven architecture.
 *
 * All fields are readonly to ensure immutability - events should never
 * be modified after creation.
 */
export interface DomainEvent {
  /** Unique identifier for this event instance (UUID v4) */
  readonly eventId: string

  /** Event type in format "aggregate.action" (e.g., "user.updated") */
  readonly eventName: string

  /** Schema version for this event type, enabling backward-compatible evolution */
  readonly eventVersion: number

  /** Timestamp when the event occurred */
  readonly occurredOn: Date

  /** ID of the aggregate that produced this event */
  readonly aggregateId: string

  /**
   * Event-specific data payload.
   * Immutable to prevent handlers from accidentally mutating event data.
   */
  readonly payload: Readonly<Record<string, unknown>>
}

/**
 * Type guard to validate that an object can be safely treated as Record<string, unknown>
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Creates a new domain event with a unique ID and current timestamp.
 *
 * @param eventName - Event type in format "aggregate.action"
 * @param aggregateId - ID of the aggregate that produced this event
 * @param payload - Event-specific data (must be a plain object)
 * @returns Immutable DomainEvent instance
 *
 * @remarks
 * The payload constraint is `object` to accept any interface type.
 * Runtime validation ensures the payload is a valid record object.
 * This is type-safe because:
 * 1. TypeScript interfaces are structurally compatible with Record<string, unknown>
 * 2. Runtime validation prevents invalid payloads (null, arrays, primitives)
 */
export function createDomainEvent<T extends object>(
  eventName: string,
  aggregateId: string,
  payload: T,
  eventVersion = 1
): DomainEvent {
  if (!isRecord(payload)) {
    throw new Error('Domain event payload must be a plain object')
  }

  return {
    eventId: crypto.randomUUID(),
    eventName,
    eventVersion,
    occurredOn: new Date(),
    aggregateId,
    payload,
  }
}
