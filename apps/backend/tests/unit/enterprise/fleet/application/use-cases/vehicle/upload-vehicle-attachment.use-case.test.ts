import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UploadVehicleAttachmentUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/upload-vehicle-attachment.use-case'
import type { VehicleRepository } from '@/enterprise/fleet/domain/vehicle/vehicle.repository'
import type {
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions,
  VehicleAttachment,
} from '@/enterprise/fleet/domain/vehicle/vehicle-attachment.entity'
import { NotFoundError } from '@/shared/errors/domain-error'
import { createMockAttachmentRepository } from '../../../../../mocks/attachment.repository.mock'
import { createMockEventBus } from '../../../../../mocks/event-bus.mock'
import { createMockFileStorage } from '../../../../../mocks/file-storage.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'

describe('UploadVehicleAttachmentUseCase (Unit)', () => {
  let useCase: UploadVehicleAttachmentUseCase
  let mockVehicleRepository: VehicleRepository
  let mockAttachmentRepository: ReturnType<
    typeof createMockAttachmentRepository<
      VehicleAttachment,
      CreateVehicleAttachmentInput,
      ListVehicleAttachmentsOptions
    >
  >
  let mockFileStorage: ReturnType<typeof createMockFileStorage>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  beforeEach(() => {
    mockVehicleRepository = {
      findById: mock(async () => ({ id: 10 })),
      txFindById: mock(async () => ({ id: 10 })),
    } as unknown as VehicleRepository

    mockAttachmentRepository = createMockAttachmentRepository()
    mockFileStorage = createMockFileStorage()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()

    useCase = new UploadVehicleAttachmentUseCase(
      mockVehicleRepository,
      mockAttachmentRepository,
      mockFileStorage,
      mockUow,
      mockEventBus
    )
  })

  it('should upload attachment when vehicle exists', async () => {
    const expectedAttachment: VehicleAttachment = {
      id: 1,
      vehicleId: 10,
      filename: 'test-file-uuid.pdf',
      originalFilename: 'document.pdf',
      filePath: '/uploads/vehicles/test-file-uuid.pdf',
      fileSize: 1024,
      contentType: 'application/pdf',
      uploadedAt: new Date('2026-02-11T08:00:00.000Z'),
    }

    mockAttachmentRepository._setTxCreateResult(expectedAttachment)
    const file = new Blob(['test-content'], { type: 'application/pdf' })

    const result = await useCase.execute({
      vehicleId: 10,
      file,
      description: 'nota fiscal',
    })

    expect(result).toEqual(expectedAttachment)
    expect(mockVehicleRepository.findById).toHaveBeenCalledWith('10')
    expect(mockVehicleRepository.txFindById).toHaveBeenCalled()
    expect(mockFileStorage.upload).toHaveBeenCalledWith(file, 'vehicles')
    expect(mockUow._getTransactionCount()).toBe(1)
  })

  it('should throw NotFoundError when vehicle does not exist', async () => {
    mockVehicleRepository.findById = mock(async () => null)

    const file = new Blob(['test-content'], { type: 'application/pdf' })

    await expect(
      useCase.execute({
        vehicleId: 999,
        file,
      })
    ).rejects.toThrow(NotFoundError)

    expect(mockFileStorage.upload).not.toHaveBeenCalled()
    expect(mockAttachmentRepository.txCreate).not.toHaveBeenCalled()
  })
})
