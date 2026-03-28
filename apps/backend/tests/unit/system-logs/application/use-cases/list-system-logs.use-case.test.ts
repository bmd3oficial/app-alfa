import { beforeEach, describe, expect, it } from 'bun:test'
import { ListSystemLogsUseCase } from '@/system-logs/application/use-cases/list-system-logs.use-case'
import { createSystemLog, resetSystemLogFactory } from '../../../factories/system-log.factory'
import { createMockSystemLogRepository } from '../../../mocks/system-log.repository.mock'

describe('ListSystemLogsUseCase', () => {
  let useCase: ListSystemLogsUseCase
  let mockRepo: ReturnType<typeof createMockSystemLogRepository>

  beforeEach(() => {
    resetSystemLogFactory()
    mockRepo = createMockSystemLogRepository()
    useCase = new ListSystemLogsUseCase(mockRepo)
  })

  it('should return paginated logs with default limit and offset', async () => {
    const logs = [createSystemLog(), createSystemLog()]
    mockRepo._setFindAllResult({ logs, total: 2 })

    const result = await useCase.execute({})

    expect(result.logs).toHaveLength(2)
    expect(result.total).toBe(2)
    expect(mockRepo.findAll).toHaveBeenCalledWith(expect.objectContaining({ limit: 50, offset: 0 }))
  })

  it('should pass custom limit and offset to repository', async () => {
    mockRepo._setFindAllResult({ logs: [], total: 0 })

    await useCase.execute({ limit: 10, offset: 20 })

    expect(mockRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 10, offset: 20 })
    )
  })

  it('should pass all filter parameters to repository', async () => {
    mockRepo._setFindAllResult({ logs: [], total: 0 })
    const from = new Date('2025-01-01')
    const to = new Date('2025-12-31')

    await useCase.execute({
      userId: 'user-1',
      action: 'create',
      module: 'users',
      entityType: 'user',
      entityId: 5,
      from,
      to,
    })

    expect(mockRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        action: 'create',
        module: 'users',
        entityType: 'user',
        entityId: 5,
        from,
        to,
      })
    )
  })

  it('should return empty result when no logs exist', async () => {
    mockRepo._setFindAllResult({ logs: [], total: 0 })

    const result = await useCase.execute({})

    expect(result.logs).toHaveLength(0)
    expect(result.total).toBe(0)
  })
})
