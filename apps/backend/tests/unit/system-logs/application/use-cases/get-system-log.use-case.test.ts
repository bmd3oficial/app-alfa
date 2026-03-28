import { beforeEach, describe, expect, it } from 'bun:test'
import { GetSystemLogUseCase } from '@/system-logs/application/use-cases/get-system-log.use-case'
import { SystemLogNotFoundError } from '@/system-logs/domain/errors/system-log.errors'
import { createSystemLog, resetSystemLogFactory } from '../../../factories/system-log.factory'
import { createMockSystemLogRepository } from '../../../mocks/system-log.repository.mock'

describe('GetSystemLogUseCase', () => {
  let useCase: GetSystemLogUseCase
  let mockRepo: ReturnType<typeof createMockSystemLogRepository>

  beforeEach(() => {
    resetSystemLogFactory()
    mockRepo = createMockSystemLogRepository()
    useCase = new GetSystemLogUseCase(mockRepo)
  })

  it('should return system log when it exists', async () => {
    const log = createSystemLog({ id: 1 })
    mockRepo._setFindByIdResult(log)

    const result = await useCase.execute({ id: 1 })

    expect(result).toEqual(log)
    expect(mockRepo.findById).toHaveBeenCalledWith(1)
  })

  it('should throw SystemLogNotFoundError when log does not exist', async () => {
    mockRepo._setFindByIdResult(null)

    await expect(useCase.execute({ id: 999 })).rejects.toThrow(SystemLogNotFoundError)
    expect(mockRepo.findById).toHaveBeenCalledWith(999)
  })

  it('should include the ID in the error message', async () => {
    mockRepo._setFindByIdResult(null)

    try {
      await useCase.execute({ id: 42 })
      expect(true).toBe(false) // should not reach
    } catch (error) {
      expect(error).toBeInstanceOf(SystemLogNotFoundError)
      expect((error as SystemLogNotFoundError).message).toContain('42')
    }
  })

  it('should return log with all fields populated', async () => {
    const now = new Date()
    const log = createSystemLog({
      id: 5,
      userId: 'user-abc',
      action: 'update',
      module: 'contracts',
      description: 'Updated contract',
      ipAddress: '192.168.1.1',
      userAgent: 'Mozilla/5.0',
      entityType: 'contract',
      entityId: 100,
      oldValues: { status: 'active' },
      newValues: { status: 'inactive' },
      createdAt: now,
    })
    mockRepo._setFindByIdResult(log)

    const result = await useCase.execute({ id: 5 })

    expect(result.userId).toBe('user-abc')
    expect(result.action).toBe('update')
    expect(result.module).toBe('contracts')
    expect(result.description).toBe('Updated contract')
    expect(result.ipAddress).toBe('192.168.1.1')
    expect(result.entityType).toBe('contract')
    expect(result.entityId).toBe(100)
    expect(result.oldValues).toEqual({ status: 'active' })
    expect(result.newValues).toEqual({ status: 'inactive' })
  })
})
