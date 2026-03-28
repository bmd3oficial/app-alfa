import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UpdateOperationUseCase } from '@/enterprise/operations/application/use-cases/update-operation.use-case'
import { OperationNotFoundError } from '@/enterprise/operations/domain/errors/operation.errors'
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

describe('UpdateOperationUseCase', () => {
  let useCase: UpdateOperationUseCase
  let mockRepo: OperationRepository
  let mockUow: UnitOfWork
  let mockEventBus: EventBus

  beforeEach(() => {
    mockRepo = {
      txFindById: mock(async (_ctx: any, id: number) => (id === 1 ? makeOperation() : null)),
      txUpdate: mock(async (_ctx: any, _id: number, data: any) =>
        makeOperation({ ...data, updatedAt: new Date() })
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

    useCase = new UpdateOperationUseCase(mockRepo, mockUow, mockEventBus)
  })

  it('updates an operation successfully', async () => {
    const result = await useCase.execute({
      operationId: 1,
      data: { title: 'Transporte atualizado' },
    })

    expect(result.title).toBe('Transporte atualizado')
    expect(mockRepo.txFindById).toHaveBeenCalled()
    expect(mockRepo.txUpdate).toHaveBeenCalled()
  })

  it('throws OperationNotFoundError when operation does not exist for findById', async () => {
    await expect(
      useCase.execute({
        operationId: 999,
        data: { title: 'Novo titulo' },
      })
    ).rejects.toBeInstanceOf(OperationNotFoundError)
  })

  it('throws OperationNotFoundError when txUpdate returns null', async () => {
    mockRepo.txUpdate = mock(async () => null)

    await expect(
      useCase.execute({
        operationId: 1,
        data: { title: 'Novo titulo' },
      })
    ).rejects.toBeInstanceOf(OperationNotFoundError)
  })

  it('publishes OperationUpdatedEvent after update', async () => {
    await useCase.execute({
      operationId: 1,
      data: { title: 'Titulo atualizado', route: 'SP-MG' },
    })

    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    const publishedEvent = (mockEventBus.publish as ReturnType<typeof mock>).mock.calls[0][0]
    expect(publishedEvent.eventName).toBe('operation.updated')
    expect(publishedEvent.payload.operationId).toBe(1)
    expect(publishedEvent.payload.changes).toEqual({ title: 'Titulo atualizado', route: 'SP-MG' })
  })

  it('executes within a transaction', async () => {
    await useCase.execute({
      operationId: 1,
      data: { notes: 'Nota atualizada' },
    })

    expect(mockUow.transaction).toHaveBeenCalledTimes(1)
  })
})
