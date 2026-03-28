import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { DeleteDriverUseCase } from '@/enterprise/fleet/application/use-cases/driver/delete-driver.use-case'
import type { Driver } from '@/enterprise/fleet/domain/driver/driver.entity'
import type { DriverRepository } from '@/enterprise/fleet/domain/driver/driver.repository'
import { DriverNotFoundError } from '@/enterprise/fleet/domain/driver/errors/driver-not-found.error'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

describe('DeleteDriverUseCase (Unit)', () => {
  let useCase: DeleteDriverUseCase
  let mockRepo: DriverRepository
  let mockUow: UnitOfWork
  let mockEventBus: EventBus

  const mockDriver: Driver = {
    id: '1',
    name: 'João Silva',
    cpf: '12345678909',
    cnh: '12345678901',
    cnhCategory: 'AB',
    cnhValidUntil: new Date('2027-12-31'),
    cnhStatus: 'Em dia',
    phone: '11999999999',
    email: 'joao@example.com',
    status: 'Ativo',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: undefined,
  }

  beforeEach(() => {
    mockRepo = {
      txFindById: mock(async () => mockDriver),
      txDelete: mock(async () => {}),
    } as unknown as DriverRepository

    mockUow = {
      transaction: mock(async (fn) => await fn({})),
    } as unknown as UnitOfWork

    mockEventBus = {
      publish: mock(async () => {}),
    } as unknown as EventBus

    useCase = new DeleteDriverUseCase(mockUow, mockRepo, mockEventBus)
  })

  it('should soft delete driver successfully', async () => {
    await useCase.execute({ driverId: '1' })

    expect(mockRepo.txFindById).toHaveBeenCalledWith(expect.anything(), '1')
    expect(mockRepo.txDelete).toHaveBeenCalledWith(expect.anything(), '1')
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    expect(mockUow.transaction).toHaveBeenCalled()
  })

  it('should throw DriverNotFoundError when driver does not exist', async () => {
    mockRepo.txFindById = mock(async () => null)

    await expect(useCase.execute({ driverId: '999' })).rejects.toThrow(DriverNotFoundError)
    expect(mockRepo.txFindById).toHaveBeenCalledWith(expect.anything(), '999')
    expect(mockRepo.txDelete).not.toHaveBeenCalled()
    expect(mockEventBus.publish).not.toHaveBeenCalled()
  })

  it('should call txDelete within transaction', async () => {
    await useCase.execute({ driverId: '1' })

    expect(mockUow.transaction).toHaveBeenCalled()
    expect(mockRepo.txDelete).toHaveBeenCalled()
  })

  it('should publish DriverDeletedEvent with correct payload', async () => {
    await useCase.execute({ driverId: '1' })

    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    const publishCall = (mockEventBus.publish as any).mock.calls[0][0]
    expect(publishCall.eventName).toBe('driver.deleted')
    expect(publishCall.payload.driverId).toBe('1')
  })
})
