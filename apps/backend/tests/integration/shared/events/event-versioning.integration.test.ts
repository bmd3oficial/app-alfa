import { beforeEach, describe, expect, it } from 'bun:test'
import type { DomainEvent } from '@/shared/domain/events/domain-event'
import { createDomainEvent } from '@/shared/domain/events/domain-event'
import {
  createAddFieldUpcaster,
  eventUpcasterRegistry,
} from '@/shared/domain/events/event-upcasters'

describe('Event Versioning Integration', () => {
  beforeEach(() => {
    // Clear registry before each test
    const registry = eventUpcasterRegistry as any
    registry.upcasters.clear()
  })

  describe('End-to-end Event Evolution', () => {
    it('should support creating events at any version and upcasting them', () => {
      // Scenario: UserCreated event evolves from v1 to v2
      // - v1: { email: string }
      // - v2: { email: string, emailVerified: boolean }

      // Register upcaster from v1→v2
      const upcaster = createAddFieldUpcaster('user.created', 1, 'emailVerified', false)
      eventUpcasterRegistry.register(upcaster)

      // Create a v1 event (legacy)
      const legacyEvent = createDomainEvent(
        'user.created',
        'user-123',
        { email: 'john@example.com' },
        1
      )

      // Simulate reading from event store and applying upcasters
      const upcasted = eventUpcasterRegistry.upcastToLatest(legacyEvent)

      // Assert
      expect(upcasted.eventVersion).toBe(2)
      expect(upcasted.payload.email).toBe('john@example.com')
      expect(upcasted.payload.emailVerified).toBe(false)
    })

    it('should handle events created at current version', () => {
      // Register upcaster
      const upcaster = createAddFieldUpcaster('user.created', 1, 'emailVerified', false)
      eventUpcasterRegistry.register(upcaster)

      // Create event at current version (v2)
      const currentEvent = createDomainEvent(
        'user.created',
        'user-123',
        {
          email: 'jane@example.com',
          emailVerified: true,
        },
        2
      )

      // Apply upcasters (should be no-op for v2)
      const result = eventUpcasterRegistry.upcastToLatest(currentEvent)

      // Assert - version unchanged
      expect(result.eventVersion).toBe(2)
      expect(result.payload.emailVerified).toBe(true)
    })

    it('should preserve event identity through upcasting', () => {
      const upcaster = createAddFieldUpcaster('contract.created', 1, 'status', 'draft')
      eventUpcasterRegistry.register(upcaster)

      const originalEvent = createDomainEvent(
        'contract.created',
        'contract-456',
        { contractNumber: '2024-001' },
        1
      )

      const upcasted = eventUpcasterRegistry.upcastToLatest(originalEvent)

      // Assert - ID and aggregate ID preserved
      expect(upcasted.eventId).toBe(originalEvent.eventId)
      expect(upcasted.aggregateId).toBe(originalEvent.aggregateId)
      expect(upcasted.eventName).toBe(originalEvent.eventName)
      expect(upcasted.occurredOn).toEqual(originalEvent.occurredOn)
    })

    it('should maintain payload immutability', () => {
      const upcaster = createAddFieldUpcaster('measurement.recorded', 1, 'unit', 'kg')
      eventUpcasterRegistry.register(upcaster)

      const originalPayload = Object.freeze({ value: 100 })
      const event = createDomainEvent('measurement.recorded', 'measurement-1', originalPayload, 1)

      // Apply upcasters
      const upcasted = eventUpcasterRegistry.upcastToLatest(event)

      // Assert - original unchanged
      expect(event.payload).toEqual({ value: 100 })
      // Assert - new payload has the field
      expect(upcasted.payload.unit).toBe('kg')
      expect(upcasted.payload.value).toBe(100)
    })
  })

  describe('Backward Compatibility Scenarios', () => {
    it('should handle multiple event types being upgraded independently', () => {
      // Register upcasters for different event types
      const userUpcaster = createAddFieldUpcaster('user.created', 1, 'source', 'web')
      const supplierUpcaster = createAddFieldUpcaster('supplier.created', 1, 'status', 'active')

      eventUpcasterRegistry.register(userUpcaster)
      eventUpcasterRegistry.register(supplierUpcaster)

      // Create v1 events of different types
      const userEvent = createDomainEvent('user.created', 'user-1', { email: 'user@ex.com' }, 1)
      const supplierEvent = createDomainEvent('supplier.created', 'supplier-1', { name: 'Acme' }, 1)

      // Apply upcasters
      const upcastedUser = eventUpcasterRegistry.upcastToLatest(userEvent)
      const upcastedSupplier = eventUpcasterRegistry.upcastToLatest(supplierEvent)

      // Assert - both upgraded correctly
      expect(upcastedUser.payload.source).toBe('web')
      expect(upcastedSupplier.payload.status).toBe('active')

      // Assert - event types isolated
      expect('status' in upcastedUser.payload).toBe(false)
      expect('source' in upcastedSupplier.payload).toBe(false)
    })

    it('should support optional upcasting for events with no schema changes', () => {
      // No upcasters registered
      const event = createDomainEvent('fleet.updated', 'fleet-1', { vehicleCount: 50 }, 1)

      // Apply upcasters (no-op since none registered)
      const result = eventUpcasterRegistry.upcastToLatest(event)

      // Assert - unchanged
      expect(result.eventVersion).toBe(1)
      expect(result.payload.vehicleCount).toBe(50)
    })
  })

  describe('Event Versioning Best Practices', () => {
    it('should demonstrate field addition pattern (backward compatible)', () => {
      // Best practice: Adding optional fields is backward compatible
      const upcaster = createAddFieldUpcaster('incident.created', 1, 'priority', 'medium')
      eventUpcasterRegistry.register(upcaster)

      const oldEvent = createDomainEvent(
        'incident.created',
        'incident-1',
        { title: 'Bug found' },
        1
      )

      const upgraded = eventUpcasterRegistry.upcastToLatest(oldEvent)

      // Assert - old data preserved, new field added with sensible default
      expect(upgraded.payload.title).toBe('Bug found')
      expect(upgraded.payload.priority).toBe('medium')
    })

    it('should demonstrate versioning enables safe schema evolution', () => {
      // v1 → v2 adds field
      const v1_to_v2 = createAddFieldUpcaster('payment.processed', 1, 'method', 'unknown')
      eventUpcasterRegistry.register(v1_to_v2)

      const legacyEvent = createDomainEvent('payment.processed', 'payment-1', { amount: 1000 }, 1)

      // Simulate reading from persistent event store
      const fromStore = legacyEvent // This is what comes out of KurrentDB
      const modernized = eventUpcasterRegistry.upcastToLatest(fromStore)

      // Event handlers can now assume v2 schema safely
      expect(modernized.payload.method).toBeDefined()
      expect(modernized.payload.amount).toBe(1000)
    })
  })
})
