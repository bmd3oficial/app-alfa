import { beforeEach, describe, expect, it } from 'bun:test'
import { UpdateUserUseCase } from '@/enterprise/identity/application/use-cases/users/update-user.use-case'
import {
  UserEmailAlreadyExistsError,
  UserNotFoundError,
} from '@/enterprise/identity/domain/errors/user.errors'
import { createUser, resetUserFactory } from '../../../../../factories/user.factory'
import { createMockEventBus } from '../../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('UpdateUserUseCase', () => {
  let useCase: UpdateUserUseCase
  let mockRepo: ReturnType<typeof createMockUserRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetUserFactory()
    mockRepo = createMockUserRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new UpdateUserUseCase(mockRepo, mockUow, mockEventBus)
  })

  describe('execute', () => {
    it('should update user name successfully in a single query', async () => {
      // Arrange
      const updatedUser = createUser({ id: 'user-1', name: 'New Name' })
      mockRepo._setTxUpdateResult(updatedUser)

      // Act
      const result = await useCase.execute({
        userId: 'user-1',
        data: { name: 'New Name' },
      })

      // Assert
      expect(result.name).toBe('New Name')
      expect(mockUow._getTransactionCount()).toBe(1)
      // Verify only txUpdate is called (no separate findById or findByEmail)
      expect(mockRepo.txUpdate).toHaveBeenCalled()
      expect(mockRepo.txFindById).not.toHaveBeenCalled()
      expect(mockRepo.txFindByEmail).not.toHaveBeenCalled()
    })

    it('should throw UserNotFoundError when user does not exist (txUpdate returns null)', async () => {
      // Arrange - txUpdate returns null when WHERE id = $1 matches no rows
      mockRepo._setTxUpdateResult(null)

      // Act & Assert
      await expect(
        useCase.execute({
          userId: 'non-existent',
          data: { name: 'New Name' },
        })
      ).rejects.toThrow(UserNotFoundError)
    })

    it('should update email when new email is unique', async () => {
      // Arrange - DB UNIQUE constraint does not fire, update succeeds
      const updatedUser = createUser({ id: 'user-1', email: 'new@test.com' })
      mockRepo._setTxUpdateResult(updatedUser)

      // Act
      const result = await useCase.execute({
        userId: 'user-1',
        data: { email: 'new@test.com' },
      })

      // Assert
      expect(result.email).toBe('new@test.com')
    })

    it('should throw UserEmailAlreadyExistsError when email is taken (DB unique constraint)', async () => {
      // Arrange - txUpdate throws UserEmailAlreadyExistsError
      // (repository adapter catches PostgreSQL 23505 and translates it)
      mockRepo._setTxUpdateThrow(new UserEmailAlreadyExistsError('taken@test.com'))

      // Act & Assert
      await expect(
        useCase.execute({
          userId: 'user-1',
          data: { email: 'taken@test.com' },
        })
      ).rejects.toThrow(UserEmailAlreadyExistsError)
    })

    it('should publish UserUpdatedEvent on successful update', async () => {
      // Arrange
      const updatedUser = createUser({ id: 'user-1', name: 'Updated Name' })
      mockRepo._setTxUpdateResult(updatedUser)

      // Act
      await useCase.execute({
        userId: 'user-1',
        data: { name: 'Updated Name' },
      })

      // Assert
      expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
      const publishedEvents = mockEventBus._getPublishedEvents()
      expect(publishedEvents).toHaveLength(1)
      expect(publishedEvents[0].eventName).toBe('user.updated')
      expect(publishedEvents[0].aggregateId).toBe('user-1')
    })

    it('should use transaction for the update operation', async () => {
      // Arrange
      const updatedUser = createUser({ id: 'user-1', name: 'New Name' })
      mockRepo._setTxUpdateResult(updatedUser)

      // Act
      await useCase.execute({
        userId: 'user-1',
        data: { name: 'New Name' },
      })

      // Assert
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txUpdate).toHaveBeenCalled()
    })

    it('should not publish event when update returns null (user not found)', async () => {
      // Arrange
      mockRepo._setTxUpdateResult(null)

      // Act
      try {
        await useCase.execute({
          userId: 'user-1',
          data: { name: 'New Name' },
        })
      } catch {
        // Expected to throw UserNotFoundError
      }

      // Assert
      expect(mockEventBus._getPublishedEvents()).toHaveLength(0)
    })

    it('should not publish event when email conflict occurs', async () => {
      // Arrange
      mockRepo._setTxUpdateThrow(new UserEmailAlreadyExistsError('taken@test.com'))

      // Act
      try {
        await useCase.execute({
          userId: 'user-1',
          data: { email: 'taken@test.com' },
        })
      } catch {
        // Expected to throw UserEmailAlreadyExistsError
      }

      // Assert
      expect(mockEventBus._getPublishedEvents()).toHaveLength(0)
    })
  })
})
