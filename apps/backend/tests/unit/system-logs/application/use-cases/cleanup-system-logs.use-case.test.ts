import { beforeEach, describe, expect, it } from 'bun:test'
import { CleanupSystemLogsUseCase } from '@/system-logs/application/use-cases/cleanup-system-logs.use-case'
import { InvalidCleanupDaysError } from '@/system-logs/domain/errors/system-log.errors'
import { createMockSystemLogRepository } from '../../../mocks/system-log.repository.mock'

describe('CleanupSystemLogsUseCase', () => {
  let useCase: CleanupSystemLogsUseCase
  let mockRepo: ReturnType<typeof createMockSystemLogRepository>

  beforeEach(() => {
    mockRepo = createMockSystemLogRepository()
    useCase = new CleanupSystemLogsUseCase(mockRepo)
  })

  it('should delete logs older than specified days', async () => {
    mockRepo._setDeleteOlderThanResult(15)

    const result = await useCase.execute({ daysToKeep: 30 })

    expect(result.deletedCount).toBe(15)
    expect(result.olderThan).toBeInstanceOf(Date)
    expect(mockRepo.deleteOlderThan).toHaveBeenCalledTimes(1)
  })

  it('should compute cutoff date correctly', async () => {
    mockRepo._setDeleteOlderThanResult(0)
    const before = new Date()
    before.setDate(before.getDate() - 7)

    const result = await useCase.execute({ daysToKeep: 7 })

    // The cutoff date should be approximately 7 days ago
    const diffMs = Math.abs(result.olderThan.getTime() - before.getTime())
    expect(diffMs).toBeLessThan(1000) // within 1 second tolerance
  })

  it('should return 0 deletedCount when no old logs exist', async () => {
    mockRepo._setDeleteOlderThanResult(0)

    const result = await useCase.execute({ daysToKeep: 30 })

    expect(result.deletedCount).toBe(0)
  })

  it('should throw InvalidCleanupDaysError for zero days', async () => {
    await expect(useCase.execute({ daysToKeep: 0 })).rejects.toThrow(InvalidCleanupDaysError)
    expect(mockRepo.deleteOlderThan).not.toHaveBeenCalled()
  })

  it('should throw InvalidCleanupDaysError for negative days', async () => {
    await expect(useCase.execute({ daysToKeep: -5 })).rejects.toThrow(InvalidCleanupDaysError)
    expect(mockRepo.deleteOlderThan).not.toHaveBeenCalled()
  })

  it('should throw InvalidCleanupDaysError for non-integer days', async () => {
    await expect(useCase.execute({ daysToKeep: 2.5 })).rejects.toThrow(InvalidCleanupDaysError)
    expect(mockRepo.deleteOlderThan).not.toHaveBeenCalled()
  })

  it('should accept valid positive integer days', async () => {
    mockRepo._setDeleteOlderThanResult(100)

    const result = await useCase.execute({ daysToKeep: 1 })

    expect(result.deletedCount).toBe(100)
    expect(mockRepo.deleteOlderThan).toHaveBeenCalledTimes(1)
  })
})
