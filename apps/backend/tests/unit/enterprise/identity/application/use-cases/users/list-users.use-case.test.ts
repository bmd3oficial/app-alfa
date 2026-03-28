import { beforeEach, describe, expect, it } from 'bun:test'
import { ListUsersUseCase } from '@/enterprise/identity/application/use-cases/users/list-users.use-case'
import { createUsers, resetUserFactory } from '../../../../../factories/user.factory'
import { createMockUserRepository } from '../../../../../mocks/user.repository.mock'

describe('ListUsersUseCase', () => {
  let useCase: ListUsersUseCase
  let mockRepo: ReturnType<typeof createMockUserRepository>

  beforeEach(() => {
    resetUserFactory()
    mockRepo = createMockUserRepository()
    useCase = new ListUsersUseCase(mockRepo)
  })

  describe('execute', () => {
    it('should return empty array when no users exist', async () => {
      // Arrange
      mockRepo._setFindAllResult([])

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toEqual([])
      expect(mockRepo.findAll).toHaveBeenCalledTimes(1)
    })

    it('should return all users with default pagination', async () => {
      // Arrange
      const users = createUsers(5)
      mockRepo._setFindAllResult(users)

      // Act
      const result = await useCase.execute()

      // Assert
      expect(result).toHaveLength(5)
      expect(mockRepo.findAll).toHaveBeenCalledWith({
        limit: 20, // default limit
        offset: 0, // default offset
      })
    })

    it('should apply custom limit when provided', async () => {
      // Arrange
      const users = createUsers(3)
      mockRepo._setFindAllResult(users)

      // Act
      const result = await useCase.execute({ limit: 10 })

      // Assert
      expect(result).toHaveLength(3)
      expect(mockRepo.findAll).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
      })
    })

    it('should apply custom offset when provided', async () => {
      // Arrange
      const users = createUsers(2)
      mockRepo._setFindAllResult(users)

      // Act
      const result = await useCase.execute({ offset: 5 })

      // Assert
      expect(result).toHaveLength(2)
      expect(mockRepo.findAll).toHaveBeenCalledWith({
        limit: 20,
        offset: 5,
      })
    })

    it('should apply both custom limit and offset when provided', async () => {
      // Arrange
      const users = createUsers(10)
      mockRepo._setFindAllResult(users)

      // Act
      const result = await useCase.execute({ limit: 50, offset: 25 })

      // Assert
      expect(result).toHaveLength(10)
      expect(mockRepo.findAll).toHaveBeenCalledWith({
        limit: 50,
        offset: 25,
      })
    })

    it('should handle empty input object', async () => {
      // Arrange
      const users = createUsers(3)
      mockRepo._setFindAllResult(users)

      // Act
      const result = await useCase.execute({})

      // Assert
      expect(result).toHaveLength(3)
      expect(mockRepo.findAll).toHaveBeenCalledWith({
        limit: 20,
        offset: 0,
      })
    })
  })
})
