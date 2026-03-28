import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { CreateDriverCommentUseCase } from '@/enterprise/fleet/application/use-cases/driver/create-driver-comment.use-case'
import type { DriverRepository } from '@/enterprise/fleet/domain/driver/driver.repository'
import type { DriverCommentRepository } from '@/enterprise/fleet/domain/driver/driver-comment.repository'
import { DriverNotFoundError } from '@/enterprise/fleet/domain/driver/errors/driver-not-found.error'
import { ValidationError } from '@/shared/errors/domain-error'

describe('CreateDriverCommentUseCase (Unit)', () => {
  let useCase: CreateDriverCommentUseCase
  let mockDriverRepository: DriverRepository
  let mockCommentRepository: DriverCommentRepository

  beforeEach(() => {
    mockDriverRepository = {
      findById: mock(async () => ({
        id: 10,
      })),
    } as unknown as DriverRepository

    mockCommentRepository = {
      create: mock(async ({ text, driverId, userId }) => ({
        id: 1,
        text,
        driverId,
        userId,
        createdAt: new Date('2026-02-11T10:00:00.000Z'),
        updatedAt: new Date('2026-02-11T10:00:00.000Z'),
      })),
      findByDriverId: mock(async () => ({
        comments: [],
        total: 0,
      })),
    }

    useCase = new CreateDriverCommentUseCase(mockDriverRepository, mockCommentRepository)
  })

  it('should create comment when driver exists', async () => {
    const result = await useCase.execute({
      text: '  Comentário de teste  ',
      driverId: 10,
      userId: 'user-1',
    })

    expect(result.text).toBe('Comentário de teste')
    expect(result.driverId).toBe(10)
    expect(result.userId).toBe('user-1')
    expect(mockDriverRepository.findById).toHaveBeenCalledWith('10')
    expect(mockCommentRepository.create).toHaveBeenCalledWith({
      text: 'Comentário de teste',
      driverId: 10,
      userId: 'user-1',
    })
  })

  it('should throw when driver does not exist', async () => {
    mockDriverRepository.findById = mock(async () => null)

    await expect(
      useCase.execute({
        text: 'Comentário',
        driverId: 999,
        userId: 'user-1',
      })
    ).rejects.toThrow(DriverNotFoundError)

    expect(mockCommentRepository.create).not.toHaveBeenCalled()
  })

  it('should throw validation error for blank text', async () => {
    await expect(
      useCase.execute({
        text: '   ',
        driverId: 10,
        userId: 'user-1',
      })
    ).rejects.toThrow(ValidationError)

    expect(mockDriverRepository.findById).not.toHaveBeenCalled()
    expect(mockCommentRepository.create).not.toHaveBeenCalled()
  })
})
