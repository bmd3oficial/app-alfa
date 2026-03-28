import { describe, expect, it } from 'bun:test'
import { CompleteOperationUseCase } from '@/enterprise/operations/application/use-cases/complete-operation.use-case'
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
  status: 'Em Andamento',
  plannedDate: new Date('2026-03-15T08:00:00Z'),
  startedAt: new Date('2026-03-15T08:30:00Z'),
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

describe('CompleteOperationUseCase', () => {
  it('transitions from Em Andamento to Concluída', async () => {
    const operation = makeOperation({ status: 'Em Andamento' })
    const completedOperation = { ...operation, status: 'Concluída' as const }

    const repository = {
      txFindById: async () => operation,
      txUpdateStatus: async () => completedOperation,
    } as unknown as OperationRepository

    const useCase = new CompleteOperationUseCase(repository, mockUow, mockEventBus)
    const result = await useCase.execute({ operationId: 1 })

    expect(result.status).toBe('Concluída')
  })

  it('throws OperationNotFoundError when not found', async () => {
    const repository = {
      txFindById: async () => null,
    } as unknown as OperationRepository

    const useCase = new CompleteOperationUseCase(repository, mockUow, mockEventBus)

    await expect(useCase.execute({ operationId: 999 })).rejects.toBeInstanceOf(
      OperationNotFoundError
    )
  })

  it('throws InvalidOperationStatusTransitionError when Planejada', async () => {
    const operation = makeOperation({ status: 'Planejada' })

    const repository = {
      txFindById: async () => operation,
    } as unknown as OperationRepository

    const useCase = new CompleteOperationUseCase(repository, mockUow, mockEventBus)

    await expect(useCase.execute({ operationId: 1 })).rejects.toBeInstanceOf(
      InvalidOperationStatusTransitionError
    )
  })

  it('throws InvalidOperationStatusTransitionError when already Cancelada', async () => {
    const operation = makeOperation({ status: 'Cancelada' })

    const repository = {
      txFindById: async () => operation,
    } as unknown as OperationRepository

    const useCase = new CompleteOperationUseCase(repository, mockUow, mockEventBus)

    await expect(useCase.execute({ operationId: 1 })).rejects.toBeInstanceOf(
      InvalidOperationStatusTransitionError
    )
  })
})
