import { beforeEach, describe, expect, it } from 'bun:test'
import { CountSystemLogsUseCase } from '@/system-logs/application/use-cases/count-system-logs.use-case'
import { createMockSystemLogRepository } from '../../../mocks/system-log.repository.mock'

describe('CountSystemLogsUseCase', () => {
  let useCase: CountSystemLogsUseCase
  let mockRepo: ReturnType<typeof createMockSystemLogRepository>

  beforeEach(() => {
    mockRepo = createMockSystemLogRepository()
    useCase = new CountSystemLogsUseCase(mockRepo)
  })

  it('should return count with no filters', async () => {
    mockRepo._setCountResult(42)

    const result = await useCase.execute({})

    expect(result).toBe(42)
    expect(mockRepo.count).toHaveBeenCalledTimes(1)
  })

  it('should pass filter parameters to repository', async () => {
    mockRepo._setCountResult(5)
    const from = new Date('2025-01-01')

    await useCase.execute({
      userId: 'user-1',
      action: 'delete',
      module: 'logs',
      from,
    })

    expect(mockRepo.count).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        action: 'delete',
        module: 'logs',
        from,
      })
    )
  })

  it('should return 0 when no logs match', async () => {
    mockRepo._setCountResult(0)

    const result = await useCase.execute({})

    expect(result).toBe(0)
  })
})
