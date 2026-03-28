import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { DeleteOperationUseCase } from '@/enterprise/operations/application/use-cases/delete-operation.use-case'
import { OperationNotFoundError } from '@/enterprise/operations/domain/errors/operation.errors'
import type { Operation } from '@/enterprise/operations/domain/operation.entity'
import type { OperationRepository } from '@/enterprise/operations/domain/operation.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

const makeOperation = (overrides?: Partial<Operation>): Operation => ({
  id: 1,
  title: 'Transporte SP-RJ',
  description: null,
  status: 'Planejada',
  plannedDate: new Date('2026-03-15T08:00:00Z'),
  startedAt: null,
  completedAt: null,
  cancelledAt: null,
  driverId: null,
  vehicleId: null,
  clientId: null,
  contractId: null,
  route: null,
  origin: null,
  destination: null,
  notes: null,
  cancellationReason: null,
  createdAt: new Date('2026-01-10T10:00:00Z'),
  updatedAt: new Date('2026-01-10T10:00:00Z'),
  ...overrides,
})

describe('DeleteOperationUseCase', () => {
  let useCase: DeleteOperationUseCase
  let mockRepo: OperationRepository
  let mockUow: UnitOfWork

  beforeEach(() => {
    mockRepo = {
      txFindById: mock(async (_ctx: any, id: number) => (id === 1 ? makeOperation() : null)),
      txDelete: mock(async () => true),
    } as unknown as OperationRepository

    mockUow = {
      transaction: mock(async (work: (ctx: any) => Promise<any>) => work({} as any)),
    } as UnitOfWork

    useCase = new DeleteOperationUseCase(mockRepo, mockUow)
  })

  it('deletes an existing operation', async () => {
    await useCase.execute({ operationId: 1 })

    expect(mockRepo.txFindById).toHaveBeenCalled()
    expect(mockRepo.txDelete).toHaveBeenCalled()
  })

  it('throws OperationNotFoundError when operation does not exist', async () => {
    await expect(useCase.execute({ operationId: 999 })).rejects.toBeInstanceOf(
      OperationNotFoundError
    )
  })

  it('executes within a transaction', async () => {
    await useCase.execute({ operationId: 1 })

    expect(mockUow.transaction).toHaveBeenCalledTimes(1)
  })
})
