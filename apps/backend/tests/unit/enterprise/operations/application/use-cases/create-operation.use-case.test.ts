import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { CreateOperationUseCase } from '@/enterprise/operations/application/use-cases/create-operation.use-case'
import type { Operation } from '@/enterprise/operations/domain/operation.entity'
import type { OperationRepository } from '@/enterprise/operations/domain/operation.repository'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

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

describe('CreateOperationUseCase', () => {
  let useCase: CreateOperationUseCase
  let mockRepo: OperationRepository
  let mockUow: UnitOfWork
  let mockEventBus: EventBus

  beforeEach(() => {
    mockRepo = {
      txCreate: mock(async (_ctx: any, input: any) =>
        makeOperation({
          title: input.title,
          description: input.description ?? null,
          plannedDate: input.plannedDate,
          driverId: input.driverId ?? null,
          vehicleId: input.vehicleId ?? null,
          clientId: input.clientId ?? null,
          contractId: input.contractId ?? null,
          route: input.route ?? null,
          origin: input.origin ?? null,
          destination: input.destination ?? null,
          notes: input.notes ?? null,
        })
      ),
    } as unknown as OperationRepository

    mockUow = {
      transaction: mock(async (work: (ctx: any) => Promise<any>) => work({} as any)),
    } as UnitOfWork

    mockEventBus = {
      publish: mock(async () => {}),
      publishAll: mock(async () => {}),
      subscribe: mock(() => {}),
      unsubscribe: mock(() => {}),
    } as EventBus

    useCase = new CreateOperationUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('creates an operation successfully', async () => {
    const input = {
      title: 'Transporte SP-RJ',
      description: 'Carga de materiais',
      plannedDate: new Date('2026-03-15T08:00:00Z'),
      driverId: 10,
      vehicleId: 5,
      clientId: 3,
      contractId: 2,
      route: 'SP-RJ via Dutra',
      origin: 'Sao Paulo',
      destination: 'Rio de Janeiro',
    }

    const result = await useCase.execute(input)

    expect(result.title).toBe('Transporte SP-RJ')
    expect(result.status).toBe('Planejada')
    expect(result.driverId).toBe(10)
    expect(mockRepo.txCreate).toHaveBeenCalled()
  })

  it('creates an operation with minimal fields', async () => {
    const input = {
      title: 'Entrega simples',
      plannedDate: new Date('2026-04-01T10:00:00Z'),
    }

    const result = await useCase.execute(input)

    expect(result.title).toBe('Entrega simples')
    expect(result.status).toBe('Planejada')
  })

  it('publishes OperationCreatedEvent after creation', async () => {
    const input = {
      title: 'Transporte MG-BA',
      plannedDate: new Date('2026-05-10T08:00:00Z'),
    }

    await useCase.execute(input)

    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    const publishedEvent = (mockEventBus.publish as ReturnType<typeof mock>).mock.calls[0][0]
    expect(publishedEvent.eventName).toBe('operation.created')
    expect(publishedEvent.payload.title).toBe('Transporte MG-BA')
    expect(publishedEvent.payload.status).toBe('Planejada')
  })

  it('executes within a transaction', async () => {
    const input = {
      title: 'Transporte PR-SC',
      plannedDate: new Date('2026-06-01T08:00:00Z'),
    }

    await useCase.execute(input)

    expect(mockUow.transaction).toHaveBeenCalledTimes(1)
  })
})
