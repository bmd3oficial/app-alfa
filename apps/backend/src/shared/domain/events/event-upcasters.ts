/**
 * Event Upcasters - Handle event schema evolution and backward compatibility
 *
 * As domain events evolve, their payload structure may change (new fields added,
 * fields renamed, nested structures modified). Upcasters transform events from
 * older versions to the current version, enabling backward compatibility.
 *
 * Pattern:
 * 1. Define an upcaster for each version transition (v1→v2, v2→v3, etc.)
 * 2. Chain upcasters to migrate events through multiple versions if needed
 * 3. Register upcasters in the registry
 * 4. Upcasters are applied during event reconstruction from the event store
 */

import type { DomainEvent } from './domain-event'

/**
 * Represents a single event version migration
 */
export interface EventUpcaster {
  /**
   * The event type this upcaster handles (e.g., "user.created")
   */
  readonly eventName: string

  /**
   * The minimum version this upcaster can handle (inclusive)
   */
  readonly fromVersion: number

  /**
   * The maximum version this upcaster can handle (inclusive)
   */
  readonly toVersion: number

  /**
   * Transform the event payload from one version to the next
   * @param event - The domain event to upcast
   * @returns The upcasted event (version incremented by 1)
   */
  upcast(event: DomainEvent): DomainEvent
}

/**
 * Registry of all event upcasters
 */
class EventUpcasterRegistry {
  private upcasters: Map<string, EventUpcaster[]> = new Map()

  /**
   * Register an upcaster
   */
  register(upcaster: EventUpcaster): void {
    const key = upcaster.eventName
    const existing = this.upcasters.get(key) ?? []
    existing.push(upcaster)
    // Sort by fromVersion to ensure ordered application
    existing.sort((a, b) => a.fromVersion - b.fromVersion)
    this.upcasters.set(key, existing)
  }

  /**
   * Get all upcasters for an event type
   */
  getUpcasters(eventName: string): EventUpcaster[] {
    return this.upcasters.get(eventName) ?? []
  }

  /**
   * Upcast an event from its current version to the latest
   * Applies all necessary upcasters in sequence
   */
  upcastToLatest(event: DomainEvent): DomainEvent {
    let current = event
    const upcasters = this.getUpcasters(event.eventName)

    for (const upcaster of upcasters) {
      // Only apply if event version is within the upcaster's range
      if (
        current.eventVersion >= upcaster.fromVersion &&
        current.eventVersion <= upcaster.toVersion
      ) {
        current = upcaster.upcast(current)
      }
    }

    return current
  }
}

export const eventUpcasterRegistry = new EventUpcasterRegistry()

/**
 * Example: User.created v1 → v2 upcaster
 *
 * Scenario: We added an 'email_verified' field to user.created event
 * Old events (v1) don't have this field, so we provide a default value
 *
 * Usage:
 * ```typescript
 * const upcaster: EventUpcaster = {
 *   eventName: 'user.created',
 *   fromVersion: 1,
 *   toVersion: 1,
 *   upcast: (event) => ({
 *     ...event,
 *     eventVersion: 2,
 *     payload: {
 *       ...event.payload,
 *       email_verified: false,  // Default for old events
 *     },
 *   }),
 * }
 * eventUpcasterRegistry.register(upcaster)
 * ```
 *
 * The system automatically applies this when reading v1 events,
 * transforming them to v2 before handlers receive them.
 */

/**
 * Helper to create a common upcaster pattern: adding a new field with a default value
 */
export function createAddFieldUpcaster(
  eventName: string,
  fromVersion: number,
  fieldName: string,
  defaultValue: unknown
): EventUpcaster {
  return {
    eventName,
    fromVersion,
    toVersion: fromVersion,
    upcast: (event) => ({
      ...event,
      eventVersion: event.eventVersion + 1,
      payload: {
        ...event.payload,
        [fieldName]: defaultValue,
      },
    }),
  }
}

/**
 * Helper to create an upcaster that renames a field in the payload
 */
export function createRenameFieldUpcaster(
  eventName: string,
  fromVersion: number,
  oldFieldName: string,
  newFieldName: string
): EventUpcaster {
  return {
    eventName,
    fromVersion,
    toVersion: fromVersion,
    upcast: (event) => {
      const newPayload = { ...event.payload }
      if (oldFieldName in newPayload) {
        newPayload[newFieldName] = newPayload[oldFieldName]
        delete newPayload[oldFieldName]
      }
      return {
        ...event,
        eventVersion: event.eventVersion + 1,
        payload: newPayload,
      }
    },
  }
}

/**
 * Helper to create an upcaster that removes a deprecated field
 */
export function createRemoveFieldUpcaster(
  eventName: string,
  fromVersion: number,
  fieldName: string
): EventUpcaster {
  return {
    eventName,
    fromVersion,
    toVersion: fromVersion,
    upcast: (event) => {
      const newPayload = { ...event.payload }
      delete newPayload[fieldName]
      return {
        ...event,
        eventVersion: event.eventVersion + 1,
        payload: newPayload,
      }
    },
  }
}
