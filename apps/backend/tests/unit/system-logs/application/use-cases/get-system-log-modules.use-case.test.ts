import { beforeEach, describe, expect, it } from 'bun:test'
import { GetSystemLogModulesUseCase } from '@/system-logs/application/use-cases/get-system-log-modules.use-case'
import { createMockSystemLogRepository } from '../../../mocks/system-log.repository.mock'

describe('GetSystemLogModulesUseCase', () => {
  let useCase: GetSystemLogModulesUseCase
  let mockRepo: ReturnType<typeof createMockSystemLogRepository>

  beforeEach(() => {
    mockRepo = createMockSystemLogRepository()
    useCase = new GetSystemLogModulesUseCase(mockRepo)
  })

  it('should return distinct module names', async () => {
    mockRepo._setModulesResult(['users', 'contracts', 'fleet'])

    const result = await useCase.execute()

    expect(result).toEqual(['users', 'contracts', 'fleet'])
    expect(mockRepo.getModules).toHaveBeenCalledTimes(1)
  })

  it('should return empty array when no modules exist', async () => {
    mockRepo._setModulesResult([])

    const result = await useCase.execute()

    expect(result).toEqual([])
  })
})
