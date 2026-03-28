import { beforeEach, describe, expect, it } from 'bun:test'
import { ListAttachmentsUseCase } from '@/shared/application/use-cases/list-attachments.use-case'
import {
  createTestAttachment,
  resetAttachmentFactory,
  type TestAttachment,
  type TestCreateAttachmentInput,
  type TestListAttachmentsOptions,
} from '../../../factories/attachment.factory'
import { createMockAttachmentRepository } from '../../../mocks/attachment.repository.mock'

describe('ListAttachmentsUseCase', () => {
  let useCase: ListAttachmentsUseCase<
    TestAttachment,
    TestCreateAttachmentInput,
    TestListAttachmentsOptions
  >
  let mockRepo: ReturnType<
    typeof createMockAttachmentRepository<
      TestAttachment,
      TestCreateAttachmentInput,
      TestListAttachmentsOptions
    >
  >

  const createOptionsFn = (input: {
    ownerId: number
    limit?: number
    offset?: number
  }): TestListAttachmentsOptions => ({
    ownerId: input.ownerId,
    limit: input.limit ?? 50,
    offset: input.offset ?? 0,
  })

  beforeEach(() => {
    resetAttachmentFactory()
    mockRepo = createMockAttachmentRepository()
    useCase = new ListAttachmentsUseCase(mockRepo, createOptionsFn)
  })

  describe('execute', () => {
    it('should return paginated attachments for owner', async () => {
      // Arrange
      const attachments = [
        createTestAttachment({ id: 1, ownerId: 123 }),
        createTestAttachment({ id: 2, ownerId: 123 }),
      ]
      mockRepo._setFindByOwnerResult({ attachments, total: 2 })

      // Act
      const result = await useCase.execute({
        ownerId: 123,
        limit: 10,
        offset: 0,
      })

      // Assert
      expect(result.attachments).toEqual(attachments)
      expect(result.total).toBe(2)
      expect(mockRepo.findByOwner).toHaveBeenCalledTimes(1)
    })

    it('should use default limit and offset when not provided', async () => {
      // Arrange
      mockRepo._setFindByOwnerResult({ attachments: [], total: 0 })

      // Act
      await useCase.execute({ ownerId: 123 })

      // Assert
      expect(mockRepo.findByOwner).toHaveBeenCalledWith({
        ownerId: 123,
        limit: 50,
        offset: 0,
      })
    })

    it('should return empty result when no attachments exist', async () => {
      // Arrange
      mockRepo._setFindByOwnerResult({ attachments: [], total: 0 })

      // Act
      const result = await useCase.execute({ ownerId: 123 })

      // Assert
      expect(result.attachments).toEqual([])
      expect(result.total).toBe(0)
    })

    it('should pass custom limit and offset to repository', async () => {
      // Arrange
      mockRepo._setFindByOwnerResult({ attachments: [], total: 0 })

      // Act
      await useCase.execute({
        ownerId: 123,
        limit: 25,
        offset: 50,
      })

      // Assert
      expect(mockRepo.findByOwner).toHaveBeenCalledWith({
        ownerId: 123,
        limit: 25,
        offset: 50,
      })
    })

    it('should return correct total for pagination', async () => {
      // Arrange
      const attachments = [createTestAttachment({ id: 3, ownerId: 123 })]
      mockRepo._setFindByOwnerResult({ attachments, total: 100 }) // Total is more than returned

      // Act
      const result = await useCase.execute({
        ownerId: 123,
        limit: 1,
        offset: 2,
      })

      // Assert
      expect(result.attachments).toHaveLength(1)
      expect(result.total).toBe(100) // Total reflects all matching, not just returned page
    })
  })
})
