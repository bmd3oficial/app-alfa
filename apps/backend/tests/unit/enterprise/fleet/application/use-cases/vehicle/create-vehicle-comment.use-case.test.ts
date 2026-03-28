import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { CreateVehicleCommentUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/create-vehicle-comment.use-case'
import { VehicleNotFoundError } from '@/enterprise/fleet/domain/vehicle/errors/vehicle-not-found.error'
import type { VehicleRepository } from '@/enterprise/fleet/domain/vehicle/vehicle.repository'
import type { VehicleCommentRepository } from '@/enterprise/fleet/domain/vehicle/vehicle-comment.repository'
import { ValidationError } from '@/shared/errors/domain-error'

describe('CreateVehicleCommentUseCase (Unit)', () => {
  let useCase: CreateVehicleCommentUseCase
  let mockVehicleRepository: VehicleRepository
  let mockCommentRepository: VehicleCommentRepository

  beforeEach(() => {
    mockVehicleRepository = {
      findById: mock(async () => ({
        id: 10,
      })),
    } as unknown as VehicleRepository

    mockCommentRepository = {
      create: mock(async ({ text, vehicleId, userId }) => ({
        id: 1,
        text,
        vehicleId,
        userId,
        createdAt: new Date('2026-02-11T10:00:00.000Z'),
        updatedAt: new Date('2026-02-11T10:00:00.000Z'),
      })),
      findByVehicleId: mock(async () => ({
        comments: [],
        total: 0,
      })),
    }

    useCase = new CreateVehicleCommentUseCase(mockVehicleRepository, mockCommentRepository)
  })

  it('should create comment when vehicle exists', async () => {
    const result = await useCase.execute({
      text: '  Comentário de teste  ',
      vehicleId: 10,
      userId: 'user-1',
    })

    expect(result.text).toBe('Comentário de teste')
    expect(result.vehicleId).toBe(10)
    expect(result.userId).toBe('user-1')
    expect(mockVehicleRepository.findById).toHaveBeenCalledWith('10')
    expect(mockCommentRepository.create).toHaveBeenCalledWith({
      text: 'Comentário de teste',
      vehicleId: 10,
      userId: 'user-1',
    })
  })

  it('should throw when vehicle does not exist', async () => {
    mockVehicleRepository.findById = mock(async () => null)

    await expect(
      useCase.execute({
        text: 'Comentário',
        vehicleId: 999,
        userId: 'user-1',
      })
    ).rejects.toThrow(VehicleNotFoundError)

    expect(mockCommentRepository.create).not.toHaveBeenCalled()
  })

  it('should throw validation error for blank text', async () => {
    await expect(
      useCase.execute({
        text: '   ',
        vehicleId: 10,
        userId: 'user-1',
      })
    ).rejects.toThrow(ValidationError)

    expect(mockVehicleRepository.findById).not.toHaveBeenCalled()
    expect(mockCommentRepository.create).not.toHaveBeenCalled()
  })
})
