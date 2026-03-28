import { beforeEach, describe, expect, it } from 'bun:test'
import type { DomainEvent } from '@/shared/domain/events/domain-event'
import {
  createAddFieldUpcaster,
  createRemoveFieldUpcaster,
  createRenameFieldUpcaster,
  eventUpcasterRegistry,
} from '@/shared/domain/events/event-upcasters'

describe('EventUpcasters', () => {
  beforeEach(() => {
    // Clear registry before each test
    const registry = eventUpcasterRegistry as any
    registry.upcasters.clear()
  })

  describe('EventUpcasterRegistry', () => {
    it('should register and apply a single upcaster', () => {
      // Arrange
      const upcaster = createAddFieldUpcaster('user.created', 1, 'email_verified', false)
      eventUpcasterRegistry.register(upcaster)

      const event: DomainEvent = {
        eventId: 'event-1',
        eventName: 'user.created',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'user-1',
        payload: {
          email: 'john@example.com',
        },
      }

      // Act
      const upcasted = eventUpcasterRegistry.upcastToLatest(event)

      // Assert
      expect(upcasted.eventVersion).toBe(2)
      expect(upcasted.payload.email_verified).toBe(false)
      expect(upcasted.payload.email).toBe('john@example.com')
    })

    it('should skip upcasters for events already at latest version', () => {
      // Arrange
      const upcaster = createAddFieldUpcaster('user.created', 1, 'email_verified', false)
      eventUpcasterRegistry.register(upcaster)

      const event: DomainEvent = {
        eventId: 'event-1',
        eventName: 'user.created',
        eventVersion: 2, // Already at v2
        occurredOn: new Date(),
        aggregateId: 'user-1',
        payload: {
          email: 'john@example.com',
          email_verified: true,
        },
      }

      // Act
      const result = eventUpcasterRegistry.upcastToLatest(event)

      // Assert - no changes
      expect(result.eventVersion).toBe(2)
      expect(result.payload.email_verified).toBe(true)
    })

    it('should apply multiple chained upcasters in order', () => {
      // Arrange - v1→v2 adds field, v2→v3 renames field
      const upcaster1 = createAddFieldUpcaster('user.created', 1, 'verified', false)
      const upcaster2 = createRenameFieldUpcaster('user.created', 2, 'email', 'emailAddress')

      eventUpcasterRegistry.register(upcaster1)
      eventUpcasterRegistry.register(upcaster2)

      const event: DomainEvent = {
        eventId: 'event-1',
        eventName: 'user.created',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'user-1',
        payload: {
          email: 'john@example.com',
        },
      }

      // Act
      const upcasted = eventUpcasterRegistry.upcastToLatest(event)

      // Assert
      expect(upcasted.eventVersion).toBe(3)
      expect(upcasted.payload.verified).toBe(false)
      expect(upcasted.payload.emailAddress).toBe('john@example.com')
      expect('email' in upcasted.payload).toBe(false)
    })

    it('should handle multiple event types independently', () => {
      // Arrange
      const userUpcaster = createAddFieldUpcaster('user.created', 1, 'email_verified', false)
      const contractUpcaster = createAddFieldUpcaster('contract.created', 1, 'status', 'active')

      eventUpcasterRegistry.register(userUpcaster)
      eventUpcasterRegistry.register(contractUpcaster)

      const userEvent: DomainEvent = {
        eventId: 'event-1',
        eventName: 'user.created',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'user-1',
        payload: { email: 'john@example.com' },
      }

      const contractEvent: DomainEvent = {
        eventId: 'event-2',
        eventName: 'contract.created',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'contract-1',
        payload: { contractNumber: '2024-001' },
      }

      // Act
      const upcastedUser = eventUpcasterRegistry.upcastToLatest(userEvent)
      const upcastedContract = eventUpcasterRegistry.upcastToLatest(contractEvent)

      // Assert
      expect(upcastedUser.payload.email_verified).toBe(false)
      expect(upcastedContract.payload.status).toBe('active')
    })
  })

  describe('createAddFieldUpcaster', () => {
    it('should add a field with default value', () => {
      // Arrange
      const upcaster = createAddFieldUpcaster('user.created', 1, 'source', 'web')
      const event: DomainEvent = {
        eventId: 'event-1',
        eventName: 'user.created',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'user-1',
        payload: { email: 'john@example.com' },
      }

      // Act
      const upcasted = upcaster.upcast(event)

      // Assert
      expect(upcasted.eventVersion).toBe(2)
      expect(upcasted.payload.source).toBe('web')
      expect(upcasted.payload.email).toBe('john@example.com')
    })

    it('should handle various default value types', () => {
      // Arrange
      const stringUpcaster = createAddFieldUpcaster('event.test', 1, 'field', 'default')
      const numberUpcaster = createAddFieldUpcaster('event.test', 1, 'field', 42)
      const boolUpcaster = createAddFieldUpcaster('event.test', 1, 'field', true)
      const objectUpcaster = createAddFieldUpcaster('event.test', 1, 'field', { nested: 'value' })

      const event: DomainEvent = {
        eventId: 'event-1',
        eventName: 'event.test',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'agg-1',
        payload: {},
      }

      // Act & Assert
      expect(stringUpcaster.upcast(event).payload.field).toBe('default')
      expect(numberUpcaster.upcast(event).payload.field).toBe(42)
      expect(boolUpcaster.upcast(event).payload.field).toBe(true)
      expect(objectUpcaster.upcast(event).payload.field).toEqual({ nested: 'value' })
    })
  })

  describe('createRenameFieldUpcaster', () => {
    it('should rename a field in payload', () => {
      // Arrange
      const upcaster = createRenameFieldUpcaster('user.created', 1, 'userId', 'id')
      const event: DomainEvent = {
        eventId: 'event-1',
        eventName: 'user.created',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'user-1',
        payload: { userId: 'user-123', email: 'john@example.com' },
      }

      // Act
      const upcasted = upcaster.upcast(event)

      // Assert
      expect(upcasted.eventVersion).toBe(2)
      expect(upcasted.payload.id).toBe('user-123')
      expect('userId' in upcasted.payload).toBe(false)
      expect(upcasted.payload.email).toBe('john@example.com')
    })

    it('should handle renaming a non-existent field gracefully', () => {
      // Arrange
      const upcaster = createRenameFieldUpcaster('user.created', 1, 'nonExistent', 'newName')
      const event: DomainEvent = {
        eventId: 'event-1',
        eventName: 'user.created',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'user-1',
        payload: { email: 'john@example.com' },
      }

      // Act
      const upcasted = upcaster.upcast(event)

      // Assert - should not add the new field if old one didn't exist
      expect('newName' in upcasted.payload).toBe(false)
      expect(upcasted.payload.email).toBe('john@example.com')
    })
  })

  describe('createRemoveFieldUpcaster', () => {
    it('should remove a field from payload', () => {
      // Arrange
      const upcaster = createRemoveFieldUpcaster('user.created', 1, 'legacyField')
      const event: DomainEvent = {
        eventId: 'event-1',
        eventName: 'user.created',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'user-1',
        payload: {
          email: 'john@example.com',
          legacyField: 'shouldBeRemoved',
        },
      }

      // Act
      const upcasted = upcaster.upcast(event)

      // Assert
      expect(upcasted.eventVersion).toBe(2)
      expect('legacyField' in upcasted.payload).toBe(false)
      expect(upcasted.payload.email).toBe('john@example.com')
    })

    it('should handle removing a non-existent field gracefully', () => {
      // Arrange
      const upcaster = createRemoveFieldUpcaster('user.created', 1, 'nonExistent')
      const event: DomainEvent = {
        eventId: 'event-1',
        eventName: 'user.created',
        eventVersion: 1,
        occurredOn: new Date(),
        aggregateId: 'user-1',
        payload: { email: 'john@example.com' },
      }

      // Act
      const upcasted = upcaster.upcast(event)

      // Assert
      expect(upcasted.eventVersion).toBe(2)
      expect(upcasted.payload.email).toBe('john@example.com')
    })
  })
})
