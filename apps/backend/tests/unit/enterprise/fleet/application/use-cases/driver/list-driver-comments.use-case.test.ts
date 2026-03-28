import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { ListDriverCommentsUseCase } from '@/enterprise/fleet/application/use-cases/driver/list-driver-comments.use-case'
import type {
  DriverCommentRepository,
  ListDriverCommentsResult,
} from '@/enterprise/fleet/domain/driver/driver-comment.repository'

describe('ListDriverCommentsUseCase (Unit)', () => {
  let useCase: ListDriverCommentsUseCase
  let mockRepository: DriverCommentRepository

  beforeEach(() => {
    mockRepository = {
      findByDriverId: mock(async () => ({
        comments: [],
        total: 0,
      })),
    }

    useCase = new ListDriverCommentsUseCase(mockRepository)
  })

  it('should list comments with provided filters', async () => {
    const expectedResult: ListDriverCommentsResult = {
      comments: [
        {
          id: 2,
          text: 'Segundo comentário',
          driverId: 10,
          userId: 'user-2',
          createdAt: new Date('2026-02-11T10:00:00.000Z'),
          updatedAt: new Date('2026-02-11T10:00:00.000Z'),
        },
        {
          id: 1,
          text: 'Primeiro comentário',
          driverId: 10,
          userId: 'user-1',
          createdAt: new Date('2026-02-11T09:00:00.000Z'),
          updatedAt: new Date('2026-02-11T09:00:00.000Z'),
        },
      ],
      total: 2,
    }

    mockRepository.findByDriverId = mock(async () => expectedResult)

    const result = await useCase.execute({
      driverId: 10,
      limit: 20,
      offset: 5,
    })

    expect(result).toEqual(expectedResult)
    expect(mockRepository.findByDriverId).toHaveBeenCalledWith({
      driverId: 10,
      limit: 20,
      offset: 5,
    })
  })

  it('should list comments with default pagination', async () => {
    const result = await useCase.execute({
      driverId: 99,
    })

    expect(result).toEqual({ comments: [], total: 0 })
    expect(mockRepository.findByDriverId).toHaveBeenCalledWith({
      driverId: 99,
      limit: undefined,
      offset: undefined,
    })
  })
})
