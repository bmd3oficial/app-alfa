import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteSystemLogUseCase } from '@/system-logs/application/use-cases/delete-system-log.use-case'
import { SystemLogNotFoundError } from '@/system-logs/domain/errors/system-log.errors'
import { createSystemLog, resetSystemLogFactory } from '../../../factories/system-log.factory'
import { createMockSystemLogRepository } from '../../../mocks/system-log.repository.mock'

describe('DeleteSystemLogUseCase', () => {
  let useCase: DeleteSystemLogUseCase
  let mockRepo: ReturnType<typeof createMockSystemLogRepository>

  beforeEach(() => {
    resetSystemLogFactory()
    mockRepo = createMockSystemLogRepository()
    useCase = new DeleteSystemLogUseCase(mockRepo)
  })

  it('should delete a log when it exists', async () => {
    const log = createSystemLog({ id: 1 })
    mockRepo._setFindByIdResult(log)
    mockRepo._setDeleteResult(true)

    const result = await useCase.execute({ id: 1 })

    expect(result.deleted).toBe(true)
    expect(result.id).toBe(1)
    expect(mockRepo.findById).toHaveBeenCalledWith(1)
    expect(mockRepo.delete).toHaveBeenCalledWith(1)
  })

  it('should throw SystemLogNotFoundError when log does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ id: 999 })).rejects.toThrow(SystemLogNotFoundError)
    expect(mockRepo.findById).toHaveBeenCalledWith(999)
    expect(mockRepo.delete).not.toHaveBeenCalled()
  })

  it('should include the ID in the error message when not found', async () => {
    mockRepo._setFindByIdResult(null)

    try {
      await useCase.execute({ id: 42 })
      expect(true).toBe(false) // should not reach
    } catch (error) {
      expect(error).toBeInstanceOf(SystemLogNotFoundError)
      expect((error as SystemLogNotFoundError).message).toContain('42')
    }
  })

  it('should call findById before delete to verify existence', async () => {
    const log = createSystemLog({ id: 10 })
    mockRepo._setFindByIdResult(log)
    mockRepo._setDeleteResult(true)

    await useCase.execute({ id: 10 })

    expect(mockRepo.findById).toHaveBeenCalledTimes(1)
    expect(mockRepo.delete).toHaveBeenCalledTimes(1)
  })
})
