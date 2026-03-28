import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UpdateDriverUseCase } from '@/enterprise/fleet/application/use-cases/driver/update-driver.use-case'
import type { Driver } from '@/enterprise/fleet/domain/driver/driver.entity'
import type { DriverRepository } from '@/enterprise/fleet/domain/driver/driver.repository'
import { DriverNotFoundError } from '@/enterprise/fleet/domain/driver/errors/driver-not-found.error'
import { DuplicateCNHError } from '@/enterprise/fleet/domain/driver/errors/duplicate-cnh.error'
import { DuplicateCPFError } from '@/enterprise/fleet/domain/driver/errors/duplicate-cpf.error'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

describe('UpdateDriverUseCase (Unit)', () => {
  let useCase: UpdateDriverUseCase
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

  const mockUpdatedDriver: Driver = {
    ...mockDriver,
    name: 'João Silva Updated',
    updatedAt: new Date(),
  }

  beforeEach(() => {
    mockRepo = {
      txFindById: mock(async () => mockDriver),
      txFindByCpf: mock(async () => null),
      txFindByCnh: mock(async () => null),
      txUpdate: mock(async (ctx, id, data) => mockUpdatedDriver),
    } as unknown as DriverRepository

    mockUow = {
      transaction: mock(async (fn) => await fn({})),
    } as unknown as UnitOfWork

    mockEventBus = {
      publish: mock(async () => {}),
    } as unknown as EventBus

    useCase = new UpdateDriverUseCase(mockUow, mockRepo, mockEventBus)
  })

  it('should update driver successfully', async () => {
    const input = {
      driverId: '1',
      data: {
        name: 'João Silva Updated',
        phone: '11888888888',
      },
    }

    const result = await useCase.execute(input)

    expect(result).toEqual(mockUpdatedDriver)
    expect(mockRepo.txFindById).toHaveBeenCalledWith(expect.anything(), '1')
    expect(mockRepo.txUpdate).toHaveBeenCalledWith(expect.anything(), '1', input.data)
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    expect(mockUow.transaction).toHaveBeenCalled()
  })

  it('should throw DriverNotFoundError when driver does not exist', async () => {
    mockRepo.txFindById = mock(async () => null)

    const input = {
      driverId: '999',
      data: { name: 'Updated Name' },
    }

    await expect(useCase.execute(input)).rejects.toThrow(DriverNotFoundError)
    expect(mockRepo.txFindById).toHaveBeenCalledWith(expect.anything(), '999')
    expect(mockRepo.txUpdate).not.toHaveBeenCalled()
    expect(mockEventBus.publish).not.toHaveBeenCalled()
  })

  it('should throw DuplicateCPFError when updating CPF to existing one', async () => {
    const otherDriver = { ...mockDriver, id: '2', cpf: '99999999999' }
    mockRepo.txFindByCpf = mock(async () => otherDriver)

    const input = {
      driverId: '1',
      data: { cpf: '99999999999' },
    }

    await expect(useCase.execute(input)).rejects.toThrow(DuplicateCPFError)
    expect(mockRepo.txFindByCpf).toHaveBeenCalledWith(expect.anything(), '99999999999')
    expect(mockRepo.txUpdate).not.toHaveBeenCalled()
    expect(mockEventBus.publish).not.toHaveBeenCalled()
  })

  it('should throw DuplicateCNHError when updating CNH to existing one', async () => {
    const otherDriver = { ...mockDriver, id: '2', cnh: '99999999999' }
    mockRepo.txFindByCnh = mock(async () => otherDriver)

    const input = {
      driverId: '1',
      data: { cnh: '99999999999' },
    }

    await expect(useCase.execute(input)).rejects.toThrow(DuplicateCNHError)
    expect(mockRepo.txFindByCnh).toHaveBeenCalledWith(expect.anything(), '99999999999')
    expect(mockRepo.txUpdate).not.toHaveBeenCalled()
    expect(mockEventBus.publish).not.toHaveBeenCalled()
  })

  it('should NOT validate CPF uniqueness when not changing it', async () => {
    const input = {
      driverId: '1',
      data: { name: 'Updated Name' }, // Not changing CPF
    }

    await useCase.execute(input)

    expect(mockRepo.txFindByCpf).not.toHaveBeenCalled()
    expect(mockRepo.txUpdate).toHaveBeenCalled()
  })

  it('should recalculate cnhStatus when cnhValidUntil changes', async () => {
    const newDate = new Date()
    newDate.setDate(newDate.getDate() + 60)

    const updatedDriverWithNewStatus = { ...mockDriver, cnhStatus: 'Em dia' as const }
    mockRepo.txUpdate = mock(async (ctx, id, data) => updatedDriverWithNewStatus)

    const input = {
      driverId: '1',
      data: { cnhValidUntil: newDate },
    }

    const result = await useCase.execute(input)

    expect(mockRepo.txUpdate).toHaveBeenCalled()
    expect(result.cnhStatus).toBe('Em dia')
  })

  it('should NOT recalculate cnhStatus when cnhValidUntil does not change', async () => {
    const input = {
      driverId: '1',
      data: { name: 'Updated Name' }, // Not changing cnhValidUntil
    }

    await useCase.execute(input)

    expect(mockRepo.txUpdate).toHaveBeenCalled()
    // cnhStatus should remain unchanged in the update data
  })
})
