import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { CreateSupplyCommentUseCase } from '@/enterprise/fleet/application/use-cases/supply/create-supply-comment.use-case'
import { SupplyNotFoundError } from '@/enterprise/fleet/domain/supply/errors/supply-not-found.error'
import type { SupplyRepository } from '@/enterprise/fleet/domain/supply/supply.repository'
import type { SupplyCommentRepository } from '@/enterprise/fleet/domain/supply/supply-comment.repository'
import { ValidationError } from '@/shared/errors/domain-error'

describe('CreateSupplyCommentUseCase (Unit)', () => {
  let useCase: CreateSupplyCommentUseCase
  let mockSupplyRepository: SupplyRepository
  let mockCommentRepository: SupplyCommentRepository

  beforeEach(() => {
    mockSupplyRepository = {
      findById: mock(async () => ({
        id: 10,
      })),
    } as unknown as SupplyRepository

    mockCommentRepository = {
      create: mock(async ({ text, supplyId, userId }) => ({
        id: 1,
        text,
        supplyId,
        userId,
        createdAt: new Date('2026-02-11T10:00:00.000Z'),
        updatedAt: new Date('2026-02-11T10:00:00.000Z'),
      })),
      findBySupplyId: mock(async () => ({
        comments: [],
        total: 0,
      })),
    }

    useCase = new CreateSupplyCommentUseCase(mockSupplyRepository, mockCommentRepository)
  })

  it('should create comment when supply exists', async () => {
    const result = await useCase.execute({
      text: '  Comentário de teste  ',
      supplyId: 10,
      userId: 'user-1',
    })

    expect(result.text).toBe('Comentário de teste')
    expect(result.supplyId).toBe(10)
    expect(result.userId).toBe('user-1')
    expect(mockSupplyRepository.findById).toHaveBeenCalledWith(10)
    expect(mockCommentRepository.create).toHaveBeenCalledWith({
      text: 'Comentário de teste',
      supplyId: 10,
      userId: 'user-1',
    })
  })

  it('should throw when supply does not exist', async () => {
    mockSupplyRepository.findById = mock(async () => null)

    await expect(
      useCase.execute({
        text: 'Comentário',
        supplyId: 999,
        userId: 'user-1',
      })
    ).rejects.toThrow(SupplyNotFoundError)

    expect(mockCommentRepository.create).not.toHaveBeenCalled()
  })

  it('should throw validation error for blank text', async () => {
    await expect(
      useCase.execute({
        text: '   ',
        supplyId: 10,
        userId: 'user-1',
      })
    ).rejects.toThrow(ValidationError)

    expect(mockSupplyRepository.findById).not.toHaveBeenCalled()
    expect(mockCommentRepository.create).not.toHaveBeenCalled()
  })
})
