import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { KurrentDBClient } from '@kurrent/kurrentdb-client'
import type { Database } from '@/shared/infra/database/connection'
import type { domainEvents } from '@/shared/infra/database/schema/system'

// Mock the logger and metrics BEFORE dynamically importing OutboxProcessor
const mockLogInfo = mock(() => {})
const mockLogWarn = mock(() => {})
const mockLogError = mock(() => {})

mock.module('@/shared/infra/logging/logger', () => {
  const mockLogger = {
    info: mockLogInfo,
    warn: mockLogWarn,
    error: mockLogError,
    debug: mock(() => {}),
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

mock.module('@/shared/infra/metrics/metrics-registry', () => ({
  outboxEventsPublished: { inc: mock(() => {}) },
  outboxDeadLetter: { inc: mock(() => {}) },
  httpRequestsTotal: { inc: mock(() => {}) },
  httpRequestDuration: { observe: mock(() => {}) },
  sseActiveConnections: { set: mock(() => {}) },
  eventBusEventsPublished: { inc: mock(() => {}) },
  eventBusEventsFailed: { inc: mock(() => {}) },
  outboxPendingEvents: { set: mock(() => {}) },
  dbPoolActiveConnections: { set: mock(() => {}) },
  dbPoolIdleConnections: { set: mock(() => {}) },
  permissionCacheEntries: { set: mock(() => {}) },
  driverSessionCacheEntries: { set: mock(() => {}) },
}))

// Dynamic import so mock.module takes effect first
const { OutboxProcessor } = await import('@/shared/infra/events/outbox-processor')

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type DomainEventRow = typeof domainEvents.$inferSelect

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makePendingEvent(overrides: Partial<DomainEventRow> = {}): DomainEventRow {
  return {
    id: 1,
    eventId: 'evt-' + crypto.randomUUID(),
    eventType: 'user.created',
    aggregateId: 'user-123',
    payload: { userId: 'user-123' },
    status: 'pending',
    retryCount: 0,
    maxRetries: 3,
    lastError: null,
    occurredAt: new Date('2025-01-01T00:00:00Z'),
    processedAt: null,
    createdAt: new Date(Date.now() - 20_000), // 20 seconds ago (past the 10s delay)
    updatedAt: new Date(),
    ...overrides,
  }
}

function makeKurrentClient(appendBehavior?: () => Promise<void>) {
  const appendToStream = mock(appendBehavior ?? (() => Promise.resolve({} as never)))
  const client = {
    appendToStream,
  } as unknown as KurrentDBClient

  return { client, appendToStream }
}

// ---------------------------------------------------------------------------
// DB mock factory
// ---------------------------------------------------------------------------

interface SelectChain {
  from: ReturnType<typeof mock>
  where: ReturnType<typeof mock>
  orderBy: ReturnType<typeof mock>
  limit: ReturnType<typeof mock>
}

interface UpdateChain {
  set: ReturnType<typeof mock>
  where: ReturnType<typeof mock>
}

interface InsertChain {
  values: ReturnType<typeof mock>
}

function makeSelectChain(resolveWith: DomainEventRow[]): SelectChain {
  const limitMock = mock(() => Promise.resolve(resolveWith))
  const orderByMock = mock(() => ({ limit: limitMock }))
  const whereMock = mock(() => ({ orderBy: orderByMock }))
  const fromMock = mock(() => ({ where: whereMock }))
  return { from: fromMock, where: whereMock, orderBy: orderByMock, limit: limitMock }
}

function makeUpdateChain(): UpdateChain {
  const whereMock = mock(() => Promise.resolve())
  const setMock = mock(() => ({ where: whereMock }))
  return { set: setMock, where: whereMock }
}

function makeInsertChain(): InsertChain {
  const valuesMock = mock(() => Promise.resolve())
  return { values: valuesMock }
}

type MockDB = {
  db: Database
  selectChain: SelectChain
  updateChain: UpdateChain
  insertChain: InsertChain
  selectMock: ReturnType<typeof mock>
  updateMock: ReturnType<typeof mock>
  insertMock: ReturnType<typeof mock>
}

function makeDatabase(pendingEvents: DomainEventRow[] = []): MockDB {
  const selectChain = makeSelectChain(pendingEvents)
  const updateChain = makeUpdateChain()
  const insertChain = makeInsertChain()

  const selectMock = mock(() => selectChain)
  const updateMock = mock(() => updateChain)
  const insertMock = mock(() => insertChain)

  const db = {
    select: selectMock,
    update: updateMock,
    insert: insertMock,
  } as unknown as Database

  return { db, selectChain, updateChain, insertChain, selectMock, updateMock, insertMock }
}

const defaultConfig = {
  streamPrefix: 'alfa',
  intervalMs: 60_000,
  batchSize: 50,
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('OutboxProcessor', () => {
  beforeEach(() => {
    mockLogInfo.mockClear()
    mockLogWarn.mockClear()
    mockLogError.mockClear()
  })

  describe('processPendingEvents()', () => {
    it('should publish pending events to KurrentDB and mark as published', async () => {
      const event = makePendingEvent()
      const { db, updateChain } = makeDatabase([event])
      const { client, appendToStream } = makeKurrentClient()

      const processor = new OutboxProcessor(db, client, defaultConfig)
      const count = await processor.processPendingEvents()

      expect(count).toBe(1)
      expect(appendToStream).toHaveBeenCalledTimes(1)
      expect(updateChain.set).toHaveBeenCalledTimes(1)

      // Verify markAsPublished sets status to 'published'
      const setArg = (updateChain.set.mock.calls[0] as unknown[])[0] as Record<string, unknown>
      expect(setArg).toMatchObject({ status: 'published' })
      expect(setArg.processedAt).toBeInstanceOf(Date)
    })

    it('should process multiple pending events', async () => {
      const events = [
        makePendingEvent({ id: 1, aggregateId: 'user-1' }),
        makePendingEvent({ id: 2, aggregateId: 'user-2' }),
        makePendingEvent({ id: 3, aggregateId: 'user-3' }),
      ]
      const { db, updateChain } = makeDatabase(events)
      const { client, appendToStream } = makeKurrentClient()

      const processor = new OutboxProcessor(db, client, defaultConfig)
      const count = await processor.processPendingEvents()

      expect(count).toBe(3)
      expect(appendToStream).toHaveBeenCalledTimes(3)
      expect(updateChain.set).toHaveBeenCalledTimes(3)
    })

    it('should increment retryCount on KurrentDB failure', async () => {
      const event = makePendingEvent({ retryCount: 0, maxRetries: 3 })
      const { db, updateChain } = makeDatabase([event])
      const { client } = makeKurrentClient(() => Promise.reject(new Error('kurrentdb unavailable')))

      const processor = new OutboxProcessor(db, client, defaultConfig)
      const count = await processor.processPendingEvents()

      expect(count).toBe(0)
      expect(updateChain.set).toHaveBeenCalledTimes(1)

      const setArg = (updateChain.set.mock.calls[0] as unknown[])[0] as Record<string, unknown>
      expect(setArg).toMatchObject({ retryCount: 1 })
      expect(typeof setArg.lastError).toBe('string')
      expect(setArg.status).toBeUndefined()
    })

    it('should move to DLQ when maxRetries is reached', async () => {
      const event = makePendingEvent({ retryCount: 2, maxRetries: 3 })
      const { db, updateChain, insertChain } = makeDatabase([event])
      const { client } = makeKurrentClient(() => Promise.reject(new Error('final failure')))

      const processor = new OutboxProcessor(db, client, defaultConfig)
      await processor.processPendingEvents()

      expect(insertChain.values).toHaveBeenCalledTimes(1)

      const dlqRecord = (insertChain.values.mock.calls[0] as unknown[])[0] as Record<
        string,
        unknown
      >
      expect(dlqRecord).toMatchObject({
        eventId: event.eventId,
        aggregateId: event.aggregateId,
        retryCount: 3,
      })

      const setArg = (updateChain.set.mock.calls[0] as unknown[])[0] as Record<string, unknown>
      expect(setArg).toMatchObject({ status: 'dead_letter' })
    })

    it('should skip processing if already processing (concurrent guard)', async () => {
      const event = makePendingEvent()

      let resolveProcessing!: () => void
      const waitForResolve = new Promise<DomainEventRow[]>((resolve) => {
        resolveProcessing = () => resolve([event])
      })

      const selectChain = {
        from: mock(() => selectChain),
        where: mock(() => selectChain),
        orderBy: mock(() => selectChain),
        limit: mock(() => waitForResolve),
      }

      const updateChain = makeUpdateChain()
      const insertChain = makeInsertChain()

      const db = {
        select: mock(() => selectChain),
        update: mock(() => updateChain),
        insert: mock(() => insertChain),
      } as unknown as Database

      const { client } = makeKurrentClient()
      const processor = new OutboxProcessor(db, client, defaultConfig)

      const firstRun = processor.processPendingEvents()

      const secondRun = processor.processPendingEvents()
      const secondResult = await secondRun
      expect(secondResult).toBe(0)

      resolveProcessing()
      await firstRun
    })

    it('should not throw on DB errors during select', async () => {
      const selectChain = {
        from: mock(() => selectChain),
        where: mock(() => selectChain),
        orderBy: mock(() => selectChain),
        limit: mock(() => Promise.reject(new Error('DB connection lost'))),
      }

      const db = {
        select: mock(() => selectChain),
        update: mock(() => makeUpdateChain()),
        insert: mock(() => makeInsertChain()),
      } as unknown as Database

      const { client } = makeKurrentClient()
      const processor = new OutboxProcessor(db, client, defaultConfig)

      await expect(processor.processPendingEvents()).resolves.toBe(0)
      expect(mockLogError).toHaveBeenCalled()
    })

    it('should return 0 when no pending events exist', async () => {
      const { db } = makeDatabase([])
      const { client, appendToStream } = makeKurrentClient()

      const processor = new OutboxProcessor(db, client, defaultConfig)
      const count = await processor.processPendingEvents()

      expect(count).toBe(0)
      expect(appendToStream).not.toHaveBeenCalled()
    })

    it('should use fallback aggregate type when event name format is invalid', async () => {
      const event = makePendingEvent({ eventType: 'invalid-event-format' })
      const { db } = makeDatabase([event])
      const { client, appendToStream } = makeKurrentClient()

      const processor = new OutboxProcessor(db, client, defaultConfig)
      await processor.processPendingEvents()

      expect(appendToStream).toHaveBeenCalledTimes(1)
      const streamName = (appendToStream.mock.calls[0] as unknown[])[0] as string
      expect(typeof streamName).toBe('string')
      expect(streamName.length).toBeGreaterThan(0)
    })
  })

  describe('start() / stop()', () => {
    it('should start the timer and stop it cleanly', async () => {
      const { db } = makeDatabase([])
      const { client } = makeKurrentClient()

      const processor = new OutboxProcessor(db, client, {
        streamPrefix: 'alfa',
        intervalMs: 10_000,
      })

      processor.start()
      expect(mockLogInfo).toHaveBeenCalledWith(
        expect.objectContaining({ intervalMs: 10_000 }),
        'Started'
      )

      processor.stop()
      expect(mockLogInfo).toHaveBeenCalledWith('Stopped')
    })

    it('should be idempotent — calling start() twice only creates one timer', async () => {
      const { db } = makeDatabase([])
      const { client } = makeKurrentClient()

      const processor = new OutboxProcessor(db, client, {
        streamPrefix: 'alfa',
        intervalMs: 50,
      })

      processor.start()
      processor.start() // second call should be a no-op

      const startedCalls = mockLogInfo.mock.calls.filter(
        (call: unknown[]) => call[1] === 'Started' || call[0] === 'Started'
      )
      expect(startedCalls.length).toBe(1)

      processor.stop()
    })

    it('should not log "Stopped" when stop() is called before start()', () => {
      const { db } = makeDatabase([])
      const { client } = makeKurrentClient()

      const processor = new OutboxProcessor(db, client, defaultConfig)

      processor.stop() // called before start — should be a no-op

      const stoppedCalls = mockLogInfo.mock.calls.filter(
        (call: unknown[]) => call[0] === 'Stopped' || call[1] === 'Stopped'
      )
      expect(stoppedCalls.length).toBe(0)
    })

    it('should trigger processPendingEvents on interval', async () => {
      const { db } = makeDatabase([])
      const { client } = makeKurrentClient()

      const processor = new OutboxProcessor(db, client, {
        streamPrefix: 'alfa',
        intervalMs: 30,
      })

      let callCount = 0
      const originalProcess = processor.processPendingEvents.bind(processor)
      processor.processPendingEvents = mock(async () => {
        callCount++
        return originalProcess()
      })

      processor.start()

      await new Promise((resolve) => setTimeout(resolve, 80))

      expect(callCount).toBeGreaterThanOrEqual(1)

      processor.stop()

      const countAfterStop = callCount

      await new Promise((resolve) => setTimeout(resolve, 80))
      expect(callCount).toBe(countAfterStop)
    })
  })

  describe('handleFailure() — DLQ boundary conditions', () => {
    it('should NOT move to DLQ when retryCount < maxRetries', async () => {
      const event = makePendingEvent({ retryCount: 1, maxRetries: 3 })
      const { db, insertChain, updateChain } = makeDatabase([event])
      const { client } = makeKurrentClient(() => Promise.reject(new Error('temporary error')))

      const processor = new OutboxProcessor(db, client, defaultConfig)
      await processor.processPendingEvents()

      expect(insertChain.values).not.toHaveBeenCalled()
      expect(updateChain.set).toHaveBeenCalledTimes(1)
      const setArg = (updateChain.set.mock.calls[0] as unknown[])[0] as Record<string, unknown>
      expect(setArg).toMatchObject({ retryCount: 2 })
    })

    it('should handle DB failure during handleFailure gracefully', async () => {
      const event = makePendingEvent({ retryCount: 2, maxRetries: 3 })

      const insertChain = {
        values: mock(() => Promise.reject(new Error('DLQ insert failed'))),
      }
      const updateChain = makeUpdateChain()

      const db = {
        select: mock(() => makeSelectChain([event])),
        update: mock(() => updateChain),
        insert: mock(() => insertChain),
      } as unknown as Database

      const { client } = makeKurrentClient(() => Promise.reject(new Error('kurrentdb error')))

      const processor = new OutboxProcessor(db, client, defaultConfig)

      await expect(processor.processPendingEvents()).resolves.toBe(0)
      expect(mockLogError).toHaveBeenCalled()
    })
  })
})
