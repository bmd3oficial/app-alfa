import { beforeEach, describe, expect, it } from 'bun:test'
import { CreateUserUseCase } from '@/enterprise/identity/application/use-cases/users/create-user.use-case'
import { UserEmailAlreadyExistsError } from '@/enterprise/identity/domain/errors/user.errors'
import { createUser, resetUserFactory } from '../../../../../factories/user.factory'
import { createMockEventBus } from '../../../../../mocks/event-bus.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('CreateUserUseCase', () => {
  let useCase: CreateUserUseCase
  let mockRepo: ReturnType<typeof createMockUserRepository>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    resetUserFactory()
    mockRepo = createMockUserRepository()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()
    useCase = new CreateUserUseCase(mockRepo, mockUow, mockEventBus)
  })

  describe('execute', () => {
    it('should create a user successfully', async () => {
      const newUser = createUser({ name: 'John Doe', email: 'john@test.com' })
      mockRepo._setTxFindByEmailResult(null)
      mockRepo._setTxCreateResult(newUser)

      const result = await useCase.execute({ name: 'John Doe', email: 'john@test.com' })

      expect(result.name).toBe('John Doe')
      expect(result.email).toBe('john@test.com')
      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })

    it('should throw UserEmailAlreadyExistsError when email already exists', async () => {
      const existingUser = createUser({ email: 'taken@test.com' })
      mockRepo._setTxFindByEmailResult(existingUser)

      await expect(useCase.execute({ name: 'New User', email: 'taken@test.com' })).rejects.toThrow(
        UserEmailAlreadyExistsError
      )

      expect(mockRepo.txCreate).not.toHaveBeenCalled()
    })

    it('should publish UserCreatedEvent on successful creation', async () => {
      const newUser = createUser({ id: 'new-user-id', name: 'Jane', email: 'jane@test.com' })
      mockRepo._setTxFindByEmailResult(null)
      mockRepo._setTxCreateResult(newUser)

      await useCase.execute({ name: 'Jane', email: 'jane@test.com' })

      expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
      const events = mockEventBus._getPublishedEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe('user.created')
      expect(events[0].aggregateId).toBe('new-user-id')
      expect(events[0].payload).toEqual(
        expect.objectContaining({
          userId: 'new-user-id',
          email: 'jane@test.com',
          name: 'Jane',
        })
      )
    })

    it('should not publish event when email conflict occurs', async () => {
      const existingUser = createUser({ email: 'taken@test.com' })
      mockRepo._setTxFindByEmailResult(existingUser)

      try {
        await useCase.execute({ name: 'New', email: 'taken@test.com' })
      } catch {
        // Expected
      }

      expect(mockEventBus._getPublishedEvents()).toHaveLength(0)
    })

    it('should default emailVerified to false', async () => {
      const newUser = createUser({ emailVerified: false })
      mockRepo._setTxFindByEmailResult(null)
      mockRepo._setTxCreateResult(newUser)

      const result = await useCase.execute({ name: 'Test', email: 'test@test.com' })

      expect(result.emailVerified).toBe(false)
    })

    it('should use transaction for email uniqueness check and creation', async () => {
      const newUser = createUser()
      mockRepo._setTxFindByEmailResult(null)
      mockRepo._setTxCreateResult(newUser)

      await useCase.execute({ name: 'Test', email: 'test@test.com' })

      expect(mockUow._getTransactionCount()).toBe(1)
      expect(mockRepo.txFindByEmail).toHaveBeenCalledTimes(1)
      expect(mockRepo.txCreate).toHaveBeenCalledTimes(1)
    })
  })
})
