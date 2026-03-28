import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { ListVehicleCommentsUseCase } from '@/enterprise/fleet/application/use-cases/vehicle/list-vehicle-comments.use-case'
import type {
  ListVehicleCommentsResult,
  VehicleCommentRepository,
} from '@/enterprise/fleet/domain/vehicle/vehicle-comment.repository'

describe('ListVehicleCommentsUseCase (Unit)', () => {
  let useCase: ListVehicleCommentsUseCase
  let mockRepository: VehicleCommentRepository

  beforeEach(() => {
    mockRepository = {
      findByVehicleId: mock(async () => ({
        comments: [],
        total: 0,
      })),
    }

    useCase = new ListVehicleCommentsUseCase(mockRepository)
  })

  it('should list comments with provided filters', async () => {
    const expectedResult: ListVehicleCommentsResult = {
      comments: [
        {
          id: 2,
          text: 'Segundo comentário',
          vehicleId: 10,
          userId: 'user-2',
          createdAt: new Date('2026-02-11T10:00:00.000Z'),
          updatedAt: new Date('2026-02-11T10:00:00.000Z'),
        },
        {
          id: 1,
          text: 'Primeiro comentário',
          vehicleId: 10,
          userId: 'user-1',
          createdAt: new Date('2026-02-11T09:00:00.000Z'),
          updatedAt: new Date('2026-02-11T09:00:00.000Z'),
        },
      ],
      total: 2,
    }

    mockRepository.findByVehicleId = mock(async () => expectedResult)

    const result = await useCase.execute({
      vehicleId: 10,
      limit: 20,
      offset: 5,
    })

    expect(result).toEqual(expectedResult)
    expect(mockRepository.findByVehicleId).toHaveBeenCalledWith({
      vehicleId: 10,
      limit: 20,
      offset: 5,
    })
  })

  it('should list comments with default pagination', async () => {
    const result = await useCase.execute({
      vehicleId: 99,
    })

    expect(result).toEqual({ comments: [], total: 0 })
    expect(mockRepository.findByVehicleId).toHaveBeenCalledWith({
      vehicleId: 99,
      limit: undefined,
      offset: undefined,
    })
  })
})
