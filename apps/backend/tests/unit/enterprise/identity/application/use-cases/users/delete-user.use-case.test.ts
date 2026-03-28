import { beforeEach, describe, expect, it } from 'bun:test'
import { DeleteUserUseCase } from '@/enterprise/identity/application/use-cases/users/delete-user.use-case'
import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import { createUser, resetUserFactory } from '../../../../../factories/user.factory'
import { createMockEventBus } from '../../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('DeleteUserUseCase', () => {
  let useCase: DeleteUserUseCase
  let mockRepo: ReturnType<typeof createMockUserRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetUserFactory()
    mockRepo = createMockUserRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new DeleteUserUseCase(mockRepo, mockUow, mockEventBus)
  })

  describe('execute', () => {
    it('should delete a user successfully', async () => {
      const user = createUser({ id: 'user-1', name: 'John', email: 'john@test.com' })
      mockRepo._setTxFindByIdResult(user)
      mockRepo._setTxDeleteResult(true)

      const result = await useCase.execute({ userId: 'user-1' })

      expect(result.deleted).toBe(true)
      expect(result.userId).toBe('user-1')
      expect(mockUow._getTransactionCount()).toBe(1)
    })

    it('should throw UserNotFoundError when user does not exist', async () => {
      mockRepo._setTxFindByIdResult(null)

      await expect(useCase.execute({ userId: 'non-existent' })).rejects.toThrow(UserNotFoundError)

      expect(mockRepo.txDelete).not.toHaveBeenCalled()
    })

    it('should publish UserDeletedEvent on successful deletion', async () => {
      const user = createUser({ id: 'user-1', name: 'John', email: 'john@test.com' })
      mockRepo._setTxFindByIdResult(user)
      mockRepo._setTxDeleteResult(true)

      await useCase.execute({ userId: 'user-1' })

      expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
      const events = mockEventBus._getPublishedEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe('user.deleted')
      expect(events[0].aggregateId).toBe('user-1')
      expect(events[0].payload).toEqual(
        expect.objectContaining({
          userId: 'user-1',
          email: 'john@test.com',
          name: 'John',
        })
      )
    })

    it('should not publish event when deletion returns false', async () => {
      const user = createUser({ id: 'user-1' })
      mockRepo._setTxFindByIdResult(user)
      mockRepo._setTxDeleteResult(false)

      const result = await useCase.execute({ userId: 'user-1' })

      expect(result.deleted).toBe(false)
      expect(mockEventBus._getPublishedEvents()).toHaveLength(0)
    })

    it('should not publish event when user not found', async () => {
      mockRepo._setTxFindByIdResult(null)

      try {
        await useCase.execute({ userId: 'non-existent' })
      } catch {
        // Expected
      }

      expect(mockEventBus._getPublishedEvents()).toHaveLength(0)
    })

    it('should use transaction for existence check and deletion', async () => {
      const user = createUser({ id: 'user-1' })
      mockRepo._setTxFindByIdResult(user)
      mockRepo._setTxDeleteResult(true)

      await useCase.execute({ userId: 'user-1' })

      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txFindById).toHaveBeenCalledTimes(1)
      expect(mockRepo.txDelete).toHaveBeenCalledTimes(1)
    })
  })
})
