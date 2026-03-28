import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { ListOperationsUseCase } from '@/enterprise/operations/application/use-cases/list-operations.use-case'
import type { Operation } from '@/enterprise/operations/domain/operation.entity'
import type { OperationRepository } from '@/enterprise/operations/domain/operation.repository'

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

describe('ListOperationsUseCase', () => {
  let useCase: ListOperationsUseCase
  let mockRepo: OperationRepository

  beforeEach(() => {
    mockRepo = {
      findAll: mock(async () => [
        makeOperation({ id: 1 }),
        makeOperation({ id: 2, title: 'Entrega BA' }),
      ]),
      count: mock(async () => 2),
    } as unknown as OperationRepository

    useCase = new ListOperationsUseCase(mockRepo)
  })

  it('returns operations and total count', async () => {
    const result = await useCase.execute({})

    expect(result.operations).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('passes filters to repository', async () => {
    const input = {
      status: 'Planejada' as const,
      driverId: 10,
      limit: 20,
      offset: 0,
    }

    await useCase.execute(input)

    expect(mockRepo.findAll).toHaveBeenCalledWith(input)
    expect(mockRepo.count).toHaveBeenCalledWith({
      status: 'Planejada',
      driverId: 10,
      search: undefined,
      vehicleId: undefined,
      clientId: undefined,
      contractId: undefined,
    })
  })

  it('returns empty list when no operations found', async () => {
    mockRepo.findAll = mock(async () => [])
    mockRepo.count = mock(async () => 0)

    const result = await useCase.execute({})

    expect(result.operations).toHaveLength(0)
    expect(result.total).toBe(0)
  })

  it('passes search filter to count', async () => {
    const input = { search: 'transporte' }

    await useCase.execute(input)

    expect(mockRepo.count).toHaveBeenCalledWith(expect.objectContaining({ search: 'transporte' }))
  })
})
