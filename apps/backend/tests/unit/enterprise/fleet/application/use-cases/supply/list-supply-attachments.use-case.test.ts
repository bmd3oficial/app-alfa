import { beforeEach, describe, expect, it } from 'bun:test'
import { ListSupplyAttachmentsUseCase } from '@/enterprise/fleet/application/use-cases/supply/list-supply-attachments.use-case'
import type {
  CreateSupplyAttachmentInput,
  ListSupplyAttachmentsOptions,
  SupplyAttachment,
} from '@/enterprise/fleet/domain/supply/supply-attachment.entity'
import { createMockAttachmentRepository } from '../../../../../mocks/attachment.repository.mock'

describe('ListSupplyAttachmentsUseCase (Unit)', () => {
  let useCase: ListSupplyAttachmentsUseCase
  let mockRepository: ReturnType<
    typeof createMockAttachmentRepository<
      SupplyAttachment,
      CreateSupplyAttachmentInput,
      ListSupplyAttachmentsOptions
    >
  >

  beforeEach(() => {
    mockRepository = createMockAttachmentRepository()
    useCase = new ListSupplyAttachmentsUseCase(mockRepository)
  })

  it('should list supply attachments with provided pagination', async () => {
    const attachments: SupplyAttachment[] = [
      {
        id: 2,
        supplyId: 10,
        filename: 'new-file.pdf',
        originalFilename: 'new.pdf',
        filePath: '/uploads/supplies/new-file.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
        uploadedAt: new Date('2026-02-11T09:00:00.000Z'),
      },
      {
        id: 1,
        supplyId: 10,
        filename: 'old-file.pdf',
        originalFilename: 'old.pdf',
        filePath: '/uploads/supplies/old-file.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
        uploadedAt: new Date('2026-02-11T08:00:00.000Z'),
      },
    ]

    mockRepository._setFindByOwnerResult({
      attachments,
      total: 2,
    })

    const result = await useCase.execute({
      supplyId: 10,
      limit: 20,
      offset: 5,
    })

    expect(result.attachments).toEqual(attachments)
    expect(result.total).toBe(2)
    expect(mockRepository.findByOwner).toHaveBeenCalledWith({
      supplyId: 10,
      limit: 20,
      offset: 5,
    })
  })

  it('should use default pagination values', async () => {
    mockRepository._setFindByOwnerResult({
      attachments: [],
      total: 0,
    })

    const result = await useCase.execute({
      supplyId: 99,
    })

    expect(result).toEqual({ attachments: [], total: 0 })
    expect(mockRepository.findByOwner).toHaveBeenCalledWith({
      supplyId: 99,
      limit: 50,
      offset: 0,
    })
  })
})
