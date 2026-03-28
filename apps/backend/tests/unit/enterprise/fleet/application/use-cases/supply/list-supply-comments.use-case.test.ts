import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { ListSupplyCommentsUseCase } from '@/enterprise/fleet/application/use-cases/supply/list-supply-comments.use-case'
import type {
  ListSupplyCommentsResult,
  SupplyCommentRepository,
} from '@/enterprise/fleet/domain/supply/supply-comment.repository'

describe('ListSupplyCommentsUseCase (Unit)', () => {
  let useCase: ListSupplyCommentsUseCase
  let mockRepository: SupplyCommentRepository

  beforeEach(() => {
    mockRepository = {
      findBySupplyId: mock(async () => ({
        comments: [],
        total: 0,
      })),
    }

    useCase = new ListSupplyCommentsUseCase(mockRepository)
  })

  it('should list comments with provided filters', async () => {
    const expectedResult: ListSupplyCommentsResult = {
      comments: [
        {
          id: 2,
          text: 'Segundo comentário',
          supplyId: 10,
          userId: 'user-2',
          createdAt: new Date('2026-02-11T10:00:00.000Z'),
          updatedAt: new Date('2026-02-11T10:00:00.000Z'),
        },
        {
          id: 1,
          text: 'Primeiro comentário',
          supplyId: 10,
          userId: 'user-1',
          createdAt: new Date('2026-02-11T09:00:00.000Z'),
          updatedAt: new Date('2026-02-11T09:00:00.000Z'),
        },
      ],
      total: 2,
    }

    mockRepository.findBySupplyId = mock(async () => expectedResult)

    const result = await useCase.execute({
      supplyId: 10,
      limit: 20,
      offset: 5,
    })

    expect(result).toEqual(expectedResult)
    expect(mockRepository.findBySupplyId).toHaveBeenCalledWith({
      supplyId: 10,
      limit: 20,
      offset: 5,
    })
  })

  it('should list comments with default pagination', async () => {
    const result = await useCase.execute({
      supplyId: 99,
    })

    expect(result).toEqual({ comments: [], total: 0 })
    expect(mockRepository.findBySupplyId).toHaveBeenCalledWith({
      supplyId: 99,
      limit: undefined,
      offset: undefined,
    })
  })
})
