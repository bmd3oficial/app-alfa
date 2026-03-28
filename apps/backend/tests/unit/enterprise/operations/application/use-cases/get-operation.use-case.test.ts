import { describe, expect, it } from 'bun:test'
import { GetOperationUseCase } from '@/enterprise/operations/application/use-cases/get-operation.use-case'
import { OperationNotFoundError } from '@/enterprise/operations/domain/errors/operation.errors'
import type { Operation } from '@/enterprise/operations/domain/operation.entity'
import type { OperationRepository } from '@/enterprise/operations/domain/operation.repository'

const makeOperation = (overrides?: Partial<Operation>): Operation => ({
  id: 1,
  title: 'Transporte SP-RJ',
  description: 'Carga de materiais',
  status: 'Planejada',
  plannedDate: new Date('2026-03-15T08:00:00Z'),
  startedAt: null,
  completedAt: null,
  cancelledAt: null,
  driverId: 10,
  vehicleId: 5,
  clientId: 3,
  contractId: 2,
  route: 'SP-RJ via Dutra',
  origin: 'Sao Paulo',
  destination: 'Rio de Janeiro',
  notes: null,
  cancellationReason: null,
  createdAt: new Date('2026-01-10T10:00:00Z'),
  updatedAt: new Date('2026-01-10T10:00:00Z'),
  ...overrides,
})

describe('GetOperationUseCase', () => {
  it('returns the operation when found', async () => {
    const expected = makeOperation()
    const repository = {
      findById: async (id: number) => (id === 1 ? expected : null),
    } as unknown as OperationRepository

    const useCase = new GetOperationUseCase(repository)
    const result = await useCase.execute({ operationId: 1 })

    expect(result).toEqual(expected)
  })

  it('throws OperationNotFoundError when operation does not exist', async () => {
    const repository = {
      findById: async () => null,
    } as unknown as OperationRepository

    const useCase = new GetOperationUseCase(repository)

    await expect(useCase.execute({ operationId: 999 })).rejects.toBeInstanceOf(
      OperationNotFoundError
    )
  })
})
