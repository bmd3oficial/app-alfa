import { beforeEach, describe, expect, it } from 'bun:test'
import { GetSystemLogActionsUseCase } from '@/system-logs/application/use-cases/get-system-log-actions.use-case'
import { createMockSystemLogRepository } from '../../../mocks/system-log.repository.mock'

describe('GetSystemLogActionsUseCase', () => {
  let useCase: GetSystemLogActionsUseCase
  let mockRepo: ReturnType<typeof createMockSystemLogRepository>

  beforeEach(() => {
    mockRepo = createMockSystemLogRepository()
    useCase = new GetSystemLogActionsUseCase(mockRepo)
  })

  it('should return distinct action names', async () => {
    mockRepo._setActionsResult(['create', 'update', 'delete'])

    const result = await useCase.execute()

    expect(result).toEqual(['create', 'update', 'delete'])
    expect(mockRepo.getActions).toHaveBeenCalledTimes(1)
  })

  it('should return empty array when no actions exist', async () => {
    mockRepo._setActionsResult([])

    const result = await useCase.execute()

    expect(result).toEqual([])
  })
})
