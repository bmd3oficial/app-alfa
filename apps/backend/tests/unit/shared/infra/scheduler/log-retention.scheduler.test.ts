import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import type { CleanupSystemLogsUseCase } from '@/system-logs/application/use-cases/cleanup-system-logs.use-case'

// Mock the logger BEFORE dynamically importing the scheduler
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

// Dynamic import so mock.module takes effect first
const { LogRetentionScheduler } = await import('@/shared/infra/scheduler/log-retention.scheduler')

function createMockCleanupUseCase() {
  const executeMock = mock(() =>
    Promise.resolve({ deletedCount: 0, olderThan: new Date('2025-11-01') })
  )

  const useCase = { execute: executeMock } as unknown as CleanupSystemLogsUseCase

  return { useCase, executeMock }
}

describe('LogRetentionScheduler', () => {
  let scheduler: InstanceType<typeof LogRetentionScheduler>
  let mockUseCase: ReturnType<typeof createMockCleanupUseCase>

  beforeEach(() => {
    mockUseCase = createMockCleanupUseCase()
    mockLogInfo.mockClear()
    mockLogWarn.mockClear()
    mockLogError.mockClear()
  })

  afterEach(() => {
    if (scheduler) {
      scheduler.stop()
    }
  })

  it('should call cleanup immediately on start', async () => {
    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 90,
      intervalMs: 60_000,
    })

    scheduler.start()

    // runCleanup is async but called without await in start(),
    // so we need to wait for the microtask queue to flush
    await new Promise((resolve) => setTimeout(resolve, 10))

    expect(mockUseCase.executeMock).toHaveBeenCalledTimes(1)
    expect(mockUseCase.executeMock).toHaveBeenCalledWith({ daysToKeep: 90 })
  })

  it('should call cleanup on each interval tick', async () => {
    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 30,
      intervalMs: 50, // short interval for testing
    })

    scheduler.start()

    // Wait for initial call + at least one interval tick
    await new Promise((resolve) => setTimeout(resolve, 120))

    // At least 2 calls: 1 immediate + 1 or more from interval
    expect(mockUseCase.executeMock.mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('should stop the interval when stop() is called', async () => {
    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 90,
      intervalMs: 50,
    })

    scheduler.start()
    expect(scheduler.isRunning()).toBe(true)

    // Wait for initial call
    await new Promise((resolve) => setTimeout(resolve, 10))
    const callCountAfterStart = mockUseCase.executeMock.mock.calls.length

    scheduler.stop()
    expect(scheduler.isRunning()).toBe(false)

    // Wait to ensure no more calls happen
    await new Promise((resolve) => setTimeout(resolve, 120))
    expect(mockUseCase.executeMock.mock.calls.length).toBe(callCountAfterStart)
  })

  it('should be idempotent - calling start() twice does not create multiple timers', async () => {
    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 90,
      intervalMs: 50,
    })

    scheduler.start()
    scheduler.start() // second call should be a no-op

    // Wait for initial + a few ticks
    await new Promise((resolve) => setTimeout(resolve, 130))

    // If two timers were created, we'd see roughly double the expected calls.
    // With 1 immediate + ~2 ticks, we expect ~3 calls. Double would be ~6.
    // Being conservative: should not exceed 5 calls in 130ms with 50ms interval.
    expect(mockUseCase.executeMock.mock.calls.length).toBeLessThanOrEqual(5)
  })

  it('should catch and log errors without crashing', async () => {
    const error = new Error('Database connection lost')
    mockUseCase.executeMock.mockImplementation(() => Promise.reject(error))

    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 90,
      intervalMs: 60_000,
    })

    scheduler.start()

    // Wait for async cleanup to complete
    await new Promise((resolve) => setTimeout(resolve, 10))

    expect(mockLogError).toHaveBeenCalledWith({ err: error }, 'Log retention cleanup failed')
    // Scheduler should still be running (not crashed)
    expect(scheduler.isRunning()).toBe(true)
  })

  it('should log when logs are deleted', async () => {
    mockUseCase.executeMock.mockImplementation(() =>
      Promise.resolve({ deletedCount: 42, olderThan: new Date('2025-11-01T00:00:00.000Z') })
    )

    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 90,
      intervalMs: 60_000,
    })

    scheduler.start()
    await new Promise((resolve) => setTimeout(resolve, 10))

    expect(mockLogInfo).toHaveBeenCalledWith(
      { deletedCount: 42, olderThan: '2025-11-01T00:00:00.000Z' },
      'Log retention cleanup completed'
    )
  })

  it('should not log when zero logs are deleted', async () => {
    mockUseCase.executeMock.mockImplementation(() =>
      Promise.resolve({ deletedCount: 0, olderThan: new Date('2025-11-01') })
    )

    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 90,
      intervalMs: 60_000,
    })

    scheduler.start()
    await new Promise((resolve) => setTimeout(resolve, 10))

    // Should log the "started" message but NOT the "cleanup completed" message
    const cleanupLogs = mockLogInfo.mock.calls.filter(
      (call: unknown[]) =>
        (typeof call[1] === 'string' && call[1] === 'Log retention cleanup completed') ||
        (typeof call[0] === 'string' && call[0] === 'Log retention cleanup completed')
    )
    expect(cleanupLogs.length).toBe(0)
  })

  it('should use ONE_DAY_MS as default interval when intervalMs is not provided', () => {
    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 90,
    })

    scheduler.start()

    expect(mockLogInfo).toHaveBeenCalledWith(
      { retentionDays: 90, intervalMs: 86400000 },
      'Log retention scheduler started'
    )
  })

  it('should stop gracefully when not running', () => {
    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 90,
    })

    // stop() on a scheduler that was never started should not throw
    expect(() => scheduler.stop()).not.toThrow()
    expect(scheduler.isRunning()).toBe(false)
  })

  it('should log start and stop messages', () => {
    scheduler = new LogRetentionScheduler(mockUseCase.useCase, {
      retentionDays: 60,
      intervalMs: 1000,
    })

    scheduler.start()
    expect(mockLogInfo).toHaveBeenCalledWith(
      { retentionDays: 60, intervalMs: 1000 },
      'Log retention scheduler started'
    )

    scheduler.stop()
    expect(mockLogInfo).toHaveBeenCalledWith('Log retention scheduler stopped')
  })
})
