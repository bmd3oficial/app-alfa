import { beforeEach, describe, expect, it } from 'bun:test'
import { ListVehicleAttachmentsUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/list-vehicle-attachments.use-case'
import type {
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions,
  VehicleAttachment,
} from '@/enterprise/fleet/domain/vehicle/vehicle-attachment.entity'
import { createMockAttachmentRepository } from '../../../../../mocks/attachment.repository.mock'

describe('ListVehicleAttachmentsUseCase (Unit)', () => {
  let useCase: ListVehicleAttachmentsUseCase
  let mockRepository: ReturnType<
    typeof createMockAttachmentRepository<
      VehicleAttachment,
      CreateVehicleAttachmentInput,
      ListVehicleAttachmentsOptions
    >
  >

  beforeEach(() => {
    mockRepository = createMockAttachmentRepository()
    useCase = new ListVehicleAttachmentsUseCase(mockRepository)
  })

  it('should list vehicle attachments with provided pagination', async () => {
    const attachments: VehicleAttachment[] = [
      {
        id: 2,
        vehicleId: 10,
        filename: 'new-file.pdf',
        originalFilename: 'new.pdf',
        filePath: '/uploads/vehicles/new-file.pdf',
        fileSize: 1024,
        contentType: 'application/pdf',
        uploadedAt: new Date('2026-02-11T09:00:00.000Z'),
      },
      {
        id: 1,
        vehicleId: 10,
        filename: 'old-file.pdf',
        originalFilename: 'old.pdf',
        filePath: '/uploads/vehicles/old-file.pdf',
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
      vehicleId: 10,
      limit: 20,
      offset: 5,
    })

    expect(result.attachments).toEqual(attachments)
    expect(result.total).toBe(2)
    expect(mockRepository.findByOwner).toHaveBeenCalledWith({
      vehicleId: 10,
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
      vehicleId: 99,
    })

    expect(result).toEqual({ attachments: [], total: 0 })
    expect(mockRepository.findByOwner).toHaveBeenCalledWith({
      vehicleId: 99,
      limit: 50,
      offset: 0,
    })
  })
})
