import { beforeEach, describe, expect, it } from 'bun:test'
import { GetUserUseCase } from '@/enterprise/identity/application/use-cases/users/get-user.use-case'
import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import { createUser, resetUserFactory } from '../../../../../factories/user.factory'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('GetUserUseCase', () => {
  let useCase: GetUserUseCase
  let mockRepo: ReturnType<typeof createMockUserRepository>

  beforeEach(() => {
    resetUserFactory()
    mockRepo = createMockUserRepository()
    useCase = new GetUserUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return user when user exists', async () => {
      // Arrange
      const expectedUser = createUser({ id: 'existing-user-id' })
      mockRepo._setFindByIdResult(expectedUser)

      // Act
      const result = await useCase.execute({ userId: 'existing-user-id' })

      // Assert
      expect(result).toEqual(expectedUser)
      expect(mockRepo.findById).toHaveBeenCalledTimes(1)
      expect(mockRepo.findById).toHaveBeenCalledWith('existing-user-id')
    })

    it('should throw UserNotFoundError when user does not exist', async () => {
      // Arrange
      mockRepo._setFindByIdResult(null)

      // Act & Assert
      await expect(useCase.execute({ userId: 'non-existent-id' })).rejects.toThrow(
        UserNotFoundError
      )
      expect(mockRepo.findById).toHaveBeenCalledTimes(1)
      expect(mockRepo.findById).toHaveBeenCalledWith('non-existent-id')
    })

    it('should throw UserNotFoundError with correct userId in error message', async () => {
      // Arrange
      mockRepo._setFindByIdResult(null)
      const userId = 'specific-user-123'

      // Act & Assert
      try {
        await useCase.execute({ userId })
        // Should not reach here
        expect(true).toBe(false)
      } catch (error) {
        expect(error).toBeInstanceOf(UserNotFoundError)
        expect((error as UserNotFoundError).message).toContain(userId)
      }
    })

    it('should return user with all fields populated', async () => {
      // Arrange
      const now = new Date()
      const expectedUser = createUser({
        id: 'full-user-id',
        name: 'John Doe',
        email: 'john@example.com',
        emailVerified: true,
        image: 'https://example.com/avatar.jpg',
        createdAt: now,
        updatedAt: now,
      })
      mockRepo._setFindByIdResult(expectedUser)

      // Act
      const result = await useCase.execute({ userId: 'full-user-id' })

      // Assert
      expect(result.id).toBe('full-user-id')
      expect(result.name).toBe('John Doe')
      expect(result.email).toBe('john@example.com')
      expect(result.emailVerified).toBe(true)
      expect(result.image).toBe('https://example.com/avatar.jpg')
      expect(result.createdAt).toEqual(now)
      expect(result.updatedAt).toEqual(now)
    })
  })
})
