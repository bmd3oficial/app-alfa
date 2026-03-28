import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UploadDriverAttachmentUseCase } from '@/enterprise/fleet/application/use-cases/driver/upload-driver-attachment.use-case'
import type { DriverRepository } from '@/enterprise/fleet/domain/driver/driver.repository'
import type {
  CreateDriverAttachmentInput,
  DriverAttachment,
  ListDriverAttachmentsOptions,
} from '@/enterprise/fleet/domain/driver/driver-attachment.entity'
import { NotFoundError } from '@/shared/errors/domain-error'
import { createMockAttachmentRepository } from '../../../../../mocks/attachment.repository.mock'
import { createMockEventBus } from '../../../../../mocks/event-bus.mock'
import { createMockFileStorage } from '../../../../../mocks/file-storage.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'

describe('UploadDriverAttachmentUseCase (Unit)', () => {
  let useCase: UploadDriverAttachmentUseCase
  let mockDriverRepository: DriverRepository
  let mockAttachmentRepository: ReturnType<
    typeof createMockAttachmentRepository<
      DriverAttachment,
      CreateDriverAttachmentInput,
      ListDriverAttachmentsOptions
    >
  >
  let mockFileStorage: ReturnType<typeof createMockFileStorage>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    mockDriverRepository = {
      findById: mock(async () => ({ id: 10 })),
      txFindById: mock(async () => ({ id: 10 })),
    } as unknown as DriverRepository

    mockAttachmentRepository = createMockAttachmentRepository()
    mockFileStorage = createMockFileStorage()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()

    useCase = new UploadDriverAttachmentUseCase(
      mockDriverRepository,
      mockAttachmentRepository,
      mockFileStorage,
      mockUow,
      mockEventBus
    )
  })

  it('should upload attachment when driver exists', async () => {
    const expectedAttachment: DriverAttachment = {
      id: 1,
      driverId: 10,
      filename: 'test-file-uuid.pdf',
      originalFilename: 'document.pdf',
      filePath: '/uploads/drivers/test-file-uuid.pdf',
      fileSize: 1024,
      contentType: 'application/pdf',
      uploadedAt: new Date('2026-02-11T08:00:00.000Z'),
    }

    mockAttachmentRepository._setTxCreateResult(expectedAttachment)
    const file = new Blob(['test-content'], { type: 'application/pdf' })

    const result = await useCase.execute({
      driverId: 10,
      file,
      description: 'documento',
    })

    expect(result).toEqual(expectedAttachment)
    expect(mockDriverRepository.findById).toHaveBeenCalledWith('10')
    expect(mockDriverRepository.txFindById).toHaveBeenCalled()
    expect(mockFileStorage.upload).toHaveBeenCalledWith(file, 'drivers')
    expect(mockUow._getTransactionCount()).toBe(1)
  })

  it('should throw NotFoundError when driver does not exist', async () => {
    mockDriverRepository.findById = mock(async () => null)

    const file = new Blob(['test-content'], { type: 'application/pdf' })

    await expect(
      useCase.execute({
        driverId: 999,
        file,
      })
    ).rejects.toThrow(NotFoundError)

    expect(mockFileStorage.upload).not.toHaveBeenCalled()
    expect(mockAttachmentRepository.txCreate).not.toHaveBeenCalled()
  })
})
