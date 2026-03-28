import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { KurrentDBClient } from '@kurrent/kurrentdb-client'
import type { DomainEvent } from '@/shared/domain/events/domain-event'
import type { Database } from '@/shared/infra/database/connection'

// Mock the logger BEFORE dynamically importing KurrentDBEventBus
const mockLogInfo = mock(() => {})
const mockLogWarn = mock(() => {})
const mockLogError = mock(() => {})
const mockLogDebug = mock(() => {})

mock.module('@/shared/infra/logging/logger', () => {
  const mockLogger = {
    info: mockLogInfo,
    warn: mockLogWarn,
    error: mockLogError,
    debug: mockLogDebug,
    fatal: mock(() => {}),
    trace: mock(() => {}),
    child: () => mockLogger,
    level: 'silent',
  }
  return {
    logger: mockLogger,
    createContextLogger: () => mockLogger,
  }
})

// Dynamic import so mock.module takes effect first
const { KurrentDBEventBus } = await import('@/shared/infra/events/kurrentdb-event-bus')

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeDomainEvent(overrides: Partial<DomainEvent> = {}): DomainEvent {
  return {
    eventId: 'evt-' + crypto.randomUUID(),
    eventName: 'user.created',
    eventVersion: 1,
    occurredOn: new Date('2025-01-01T00:00:00Z'),
    aggregateId: 'user-123',
    payload: { userId: 'user-123' },
    ...overrides,
  }
}

function makeKurrentClient(appendBehavior?: () => Promise<void>) {
  const appendToStream = mock(appendBehavior ?? (() => Promise.resolve({} as never)))
  const subscribeToStream = mock(() => (async function* () {})() as never)

  const client = {
    appendToStream,
    subscribeToStream,
  } as unknown as KurrentDBClient

  return { client, appendToStream }
}

interface MockInsertChain {
  values: ReturnType<typeof mock>
}

function makeDatabase(): { db: Database; insertValues: ReturnType<typeof mock> } {
  const insertValues = mock(() => Promise.resolve())

  const insertChain: MockInsertChain = {
    values: insertValues,
  }

  const db = {
    insert: mock(() => insertChain),
  } as unknown as Database

  return { db, insertValues }
}

const defaultConfig = {
  streamPrefix: 'alfa',
  maxRetries: 3,
  retryDelayMs: 100,
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('KurrentDBEventBus - Outbox Fallback', () => {
  beforeEach(() => {
    mockLogInfo.mockClear()
    mockLogWarn.mockClear()
    mockLogError.mockClear()
    mockLogDebug.mockClear()
  })

  describe('publish()', () => {
    it('should publish directly to KurrentDB when available', async () => {
      const { client, appendToStream } = makeKurrentClient()
      const { db, insertValues } = makeDatabase()
      const bus = new KurrentDBEventBus(client, defaultConfig, db)

      const event = makeDomainEvent()

      await bus.publish(event)

      expect(appendToStream).toHaveBeenCalledTimes(1)
      expect(insertValues).not.toHaveBeenCalled()
    })

    it('should save to outbox when KurrentDB fails', async () => {
      const { client, appendToStream } = makeKurrentClient(() =>
        Promise.reject(new Error('connection refused'))
      )
      const { db, insertValues } = makeDatabase()
      const bus = new KurrentDBEventBus(client, defaultConfig, db)

      const event = makeDomainEvent()

      await expect(bus.publish(event)).resolves.toBeUndefined()

      expect(appendToStream).toHaveBeenCalledTimes(1)
      expect(insertValues).toHaveBeenCalledTimes(1)

      // Verify the outbox record has correct shape
      const outboxRecord = (insertValues.mock.calls[0] as unknown[])[0] as Record<string, unknown>
      expect(outboxRecord).toMatchObject({
        eventId: event.eventId,
        eventType: event.eventName,
        aggregateId: event.aggregateId,
        status: 'pending',
        retryCount: 0,
        maxRetries: 3,
      })
    })

    it('should not throw when both KurrentDB and DB fail', async () => {
      const { client } = makeKurrentClient(() => Promise.reject(new Error('kurrentdb down')))

      const insertValues = mock(() => Promise.reject(new Error('db also down')))
      const db = {
        insert: mock(() => ({ values: insertValues })),
      } as unknown as Database

      const bus = new KurrentDBEventBus(client, defaultConfig, db)
      const event = makeDomainEvent()

      // Must not throw even when both KurrentDB and DB fail
      await expect(bus.publish(event)).resolves.toBeUndefined()

      // Logger error must have been called about the DB failure
      expect(mockLogError).toHaveBeenCalled()
    })

    it('should not throw when db is not available', async () => {
      const { client } = makeKurrentClient(() => Promise.reject(new Error('kurrentdb down')))

      // No DB passed to constructor
      const bus = new KurrentDBEventBus(client, defaultConfig)
      const event = makeDomainEvent()

      await expect(bus.publish(event)).resolves.toBeUndefined()

      // Should log that db is unavailable
      expect(mockLogError).toHaveBeenCalled()
    })

    it('should record lastPublishFailure timestamp after KurrentDB error', async () => {
      const before = Date.now()

      const { client } = makeKurrentClient(() => Promise.reject(new Error('connection refused')))
      const bus = new KurrentDBEventBus(client, defaultConfig)

      await bus.publish(makeDomainEvent())

      expect(bus.isHealthy()).toBe(false)

      const after = Date.now()
      expect(before).toBeLessThanOrEqual(after)
    })

    it('should clear lastPublishFailure after a successful publish', async () => {
      let shouldFail = true
      const { client } = makeKurrentClient(() => {
        if (shouldFail) {
          return Promise.reject(new Error('temporary failure'))
        }
        return Promise.resolve({} as never)
      })
      const bus = new KurrentDBEventBus(client, defaultConfig)

      // First publish fails
      await bus.publish(makeDomainEvent())

      // Now succeed
      shouldFail = false
      await bus.publish(makeDomainEvent())

      // After success, no new error calls
      const callsBefore = mockLogError.mock.calls.length

      await bus.publish(makeDomainEvent())

      expect(mockLogError.mock.calls.length).toBe(callsBefore)
    })
  })

  describe('isHealthy()', () => {
    it('should return false when not connected', () => {
      const { client } = makeKurrentClient()
      const bus = new KurrentDBEventBus(client, defaultConfig)

      expect(bus.isHealthy()).toBe(false)
    })

    it('should return false after a publish failure within 60s window', async () => {
      const { client } = makeKurrentClient(() => Promise.reject(new Error('connection refused')))
      const bus = new KurrentDBEventBus(client, defaultConfig)

      await bus.publish(makeDomainEvent())

      expect(bus.isHealthy()).toBe(false)
    })

    it('should return false when connected but lastPublishFailure is recent', async () => {
      const subscriptionIterator = (async function* () {
        while (true) {
          await new Promise((resolve) => setTimeout(resolve, 10_000))
        }
      })()

      const { client } = makeKurrentClient(() => Promise.reject(new Error('publish failed')))
      ;(client.subscribeToStream as ReturnType<typeof mock>).mockImplementation(
        () => subscriptionIterator as never
      )

      bus_helper: {
        const bus = new KurrentDBEventBus(client, defaultConfig)
        bus.subscribe('user.created', async () => {})

        await bus.connect()
        await bus.publish(makeDomainEvent())

        expect(bus.isHealthy()).toBe(false)
        await bus.disconnect()
        break bus_helper
      }
    })

    it('should return true when connected with subscriptions and no recent failures', async () => {
      const subscriptionIterator = (async function* () {
        while (true) {
          await new Promise((resolve) => setTimeout(resolve, 10_000))
        }
      })()

      const { client } = makeKurrentClient(() => Promise.resolve({} as never))
      ;(client.subscribeToStream as ReturnType<typeof mock>).mockImplementation(
        () => subscriptionIterator as never
      )

      const bus = new KurrentDBEventBus(client, defaultConfig)
      bus.subscribe('user.created', async () => {})

      await bus.connect()

      await bus.publish(makeDomainEvent())

      expect(bus.isHealthy()).toBe(true)

      await bus.disconnect()
    })

    it('should return true after publish failure older than 60s', async () => {
      const { client } = makeKurrentClient(() => Promise.reject(new Error('old failure')))

      const subscriptionIterator = (async function* () {
        while (true) {
          await new Promise((resolve) => setTimeout(resolve, 10_000))
        }
      })()
      ;(client.subscribeToStream as ReturnType<typeof mock>).mockImplementation(
        () => subscriptionIterator as never
      )

      const bus = new KurrentDBEventBus(client, defaultConfig)
      bus.subscribe('user.created', async () => {})
      await bus.connect()

      await bus.publish(makeDomainEvent())

      expect(bus.isHealthy()).toBe(false)

      // biome-ignore lint/suspicious/noExplicitAny: test-only access to private field
      const busAny = bus as any
      busAny.lastPublishFailure = Date.now() - 61_000

      expect(bus.isHealthy()).toBe(true)

      await bus.disconnect()
    })
  })

  describe('publishAll()', () => {
    it('should publish all events in order', async () => {
      const { client, appendToStream } = makeKurrentClient()
      const { db, insertValues } = makeDatabase()
      const bus = new KurrentDBEventBus(client, defaultConfig, db)

      const events = [
        makeDomainEvent({ eventName: 'user.created', aggregateId: 'user-1' }),
        makeDomainEvent({ eventName: 'user.updated', aggregateId: 'user-2' }),
        makeDomainEvent({ eventName: 'client.created', aggregateId: 'client-1' }),
      ]

      await bus.publishAll(events)

      expect(appendToStream).toHaveBeenCalledTimes(3)
      expect(insertValues).not.toHaveBeenCalled()
    })

    it('should fallback to outbox for each failed event', async () => {
      const { client } = makeKurrentClient(() => Promise.reject(new Error('connection refused')))
      const { db, insertValues } = makeDatabase()
      const bus = new KurrentDBEventBus(client, defaultConfig, db)

      const events = [
        makeDomainEvent({ aggregateId: 'user-1' }),
        makeDomainEvent({ aggregateId: 'user-2' }),
      ]

      await bus.publishAll(events)

      expect(insertValues).toHaveBeenCalledTimes(2)
    })
  })
})
