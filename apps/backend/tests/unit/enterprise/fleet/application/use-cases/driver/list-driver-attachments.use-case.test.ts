import { beforeEach, describe, expect, it } from 'bun:test'
import { ListDriverAttachmentsUseCase } from '@/enterprise/fleet/application/use-cases/driver/list-driver-attachments.use-case'
import type {
  CreateDriverAttachmentInput,
  DriverAttachment,
  ListDriverAttachmentsOptions,
} from '@/enterprise/fleet/domain/driver/driver-attachment.entity'
import { createMockAttachmentRepository } from '../../../../../mocks/attachment.repository.mock'

describe('ListDriverAttachmentsUseCase (Unit)', () => {
  let useCase: ListDriverAttachmentsUseCase
  let mockRepository: ReturnType<
    typeof createMockAttachmentRepository<
      DriverAttachment,
      CreateDriverAttachmentInput,
      ListDriverAttachmentsOptions
    >
  >

  beforeEach(() => {
    mockRepository = createMockAttachmentRepository()
    useCase = new ListDriverAttachmentsUseCase(mockRepository)
  })

  it('should list driver attachments with provided pagination', async () => {
    const attachments: DriverAttachment[] = [
      {
        id: 2,
        driverId: 10,
        filename: 'new-file.pdf',
        originalFilename: 'new.pdf',
        filePath: '/uploads/drivers/new-file.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
        uploadedAt: new Date('2026-02-11T09:00:00.000Z'),
      },
      {
        id: 1,
        driverId: 10,
        filename: 'old-file.pdf',
        originalFilename: 'old.pdf',
        filePath: '/uploads/drivers/old-file.pdf',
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
      driverId: 10,
      limit: 20,
      offset: 5,
    })

    expect(result.attachments).toEqual(attachments)
    expect(result.total).toBe(2)
    expect(mockRepository.findByOwner).toHaveBeenCalledWith({
      driverId: 10,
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
      driverId: 99,
    })

    expect(result).toEqual({ attachments: [], total: 0 })
    expect(mockRepository.findByOwner).toHaveBeenCalledWith({
      driverId: 99,
      limit: 50,
      offset: 0,
    })
  })
})
