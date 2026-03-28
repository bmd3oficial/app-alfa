import { describe, expect, it } from 'bun:test'
import { CancelOperationUseCase } from '@/enterprise/operations/application/use-cases/cancel-operation.use-case'
import {
  InvalidOperationStatusTransitionError,
  OperationNotFoundError,
} from '@/enterprise/operations/domain/errors/operation.errors'
import type { Operation } from '@/enterprise/operations/domain/operation.entity'
import type { OperationRepository } from '@/enterprise/operations/domain/operation.repository'
import type { EventBus } from '@/shared/domain/events/event-bus'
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

const mockUow: UnitOfWork = {
  transaction: async (work) => work({} as any),
}

const mockEventBus: EventBus = {
  publish: async () => {},
  publishAll: async () => {},
  subscribe: () => {},
  unsubscribe: () => {},
}

describe('CancelOperationUseCase', () => {
  it('cancels a Planejada operation', async () => {
    const operation = makeOperation({ status: 'Planejada' })
    const cancelledOperation = { ...operation, status: 'Cancelada' as const }

    const repository = {
      txFindById: async () => operation,
      txUpdateStatus: async () => cancelledOperation,
    } as unknown as OperationRepository

    const useCase = new CancelOperationUseCase(repository, mockUow, mockEventBus)
    const result = await useCase.execute({ operationId: 1, reason: 'Cliente cancelou' })

    expect(result.status).toBe('Cancelada')
  })

  it('cancels an Em Andamento operation', async () => {
    const operation = makeOperation({ status: 'Em Andamento' })
    const cancelledOperation = { ...operation, status: 'Cancelada' as const }

    const repository = {
      txFindById: async () => operation,
      txUpdateStatus: async () => cancelledOperation,
    } as unknown as OperationRepository

    const useCase = new CancelOperationUseCase(repository, mockUow, mockEventBus)
    const result = await useCase.execute({ operationId: 1 })

    expect(result.status).toBe('Cancelada')
  })

  it('throws OperationNotFoundError when not found', async () => {
    const repository = {
      txFindById: async () => null,
    } as unknown as OperationRepository

    const useCase = new CancelOperationUseCase(repository, mockUow, mockEventBus)

    await expect(useCase.execute({ operationId: 999 })).rejects.toBeInstanceOf(
      OperationNotFoundError
    )
  })

  it('throws InvalidOperationStatusTransitionError when already Concluída', async () => {
    const operation = makeOperation({ status: 'Concluída' })

    const repository = {
      txFindById: async () => operation,
    } as unknown as OperationRepository

    const useCase = new CancelOperationUseCase(repository, mockUow, mockEventBus)

    await expect(useCase.execute({ operationId: 1 })).rejects.toBeInstanceOf(
      InvalidOperationStatusTransitionError
    )
  })

  it('throws InvalidOperationStatusTransitionError when already Cancelada', async () => {
    const operation = makeOperation({ status: 'Cancelada' })

    const repository = {
      txFindById: async () => operation,
    } as unknown as OperationRepository

    const useCase = new CancelOperationUseCase(repository, mockUow, mockEventBus)

    await expect(useCase.execute({ operationId: 1 })).rejects.toBeInstanceOf(
      InvalidOperationStatusTransitionError
    )
  })
})
