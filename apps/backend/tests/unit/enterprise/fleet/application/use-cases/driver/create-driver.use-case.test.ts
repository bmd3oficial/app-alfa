import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { CreateDriverUseCase } from '@/enterprise/fleet/application/use-cases/driver/create-driver.use-case'
import type { Driver } from '@/enterprise/fleet/domain/driver/driver.entity'
import type { DriverRepository } from '@/enterprise/fleet/domain/driver/driver.repository'
import { DuplicateCNHError } from '@/enterprise/fleet/domain/driver/errors/duplicate-cnh.error'
import { DuplicateCPFError } from '@/enterprise/fleet/domain/driver/errors/duplicate-cpf.error'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

describe('CreateDriverUseCase (Unit)', () => {
  let useCase: CreateDriverUseCase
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
      txFindByCpf: mock(async () => null),
      txFindByCnh: mock(async () => null),
      txCreate: mock(async (ctx, input) => mockDriver),
    } as unknown as DriverRepository

    mockUow = {
      transaction: mock(async (fn) => await fn({})),
    } as unknown as UnitOfWork

    mockEventBus = {
      publish: mock(async () => {}),
    } as unknown as EventBus

    useCase = new CreateDriverUseCase(mockUow, mockRepo, mockEventBus)
  })

  it('should create driver successfully', async () => {
    const input = {
      name: 'João Silva',
      cpf: '12345678909',
      cnh: '12345678901',
      cnhCategory: 'AB' as const,
      cnhValidUntil: new Date('2027-12-31'),
      phone: '11999999999',
      email: 'joao@example.com',
    }

    const result = await useCase.execute(input)

    expect(result).toEqual(mockDriver)
    expect(mockRepo.txFindByCpf).toHaveBeenCalledWith(expect.anything(), '12345678909')
    expect(mockRepo.txFindByCnh).toHaveBeenCalledWith(expect.anything(), '12345678901')
    expect(mockRepo.txCreate).toHaveBeenCalled()
    expect(mockEventBus.publish).toHaveBeenCalledTimes(1)
    expect(mockUow.transaction).toHaveBeenCalled()
  })

  it('should throw DuplicateCPFError when CPF exists', async () => {
    mockRepo.txFindByCpf = mock(async () => mockDriver)

    const input = {
      name: 'João Silva',
      cpf: '12345678909',
      cnh: '12345678901',
      cnhCategory: 'AB' as const,
      cnhValidUntil: new Date('2027-12-31'),
    }

    await expect(useCase.execute(input)).rejects.toThrow(DuplicateCPFError)
    expect(mockRepo.txFindByCpf).toHaveBeenCalledWith(expect.anything(), '12345678909')
    expect(mockRepo.txCreate).not.toHaveBeenCalled()
    expect(mockEventBus.publish).not.toHaveBeenCalled()
  })

  it('should throw DuplicateCNHError when CNH exists', async () => {
    mockRepo.txFindByCnh = mock(async () => mockDriver)

    const input = {
      name: 'João Silva',
      cpf: '12345678909',
      cnh: '12345678901',
      cnhCategory: 'AB' as const,
      cnhValidUntil: new Date('2027-12-31'),
    }

    await expect(useCase.execute(input)).rejects.toThrow(DuplicateCNHError)
    expect(mockRepo.txFindByCnh).toHaveBeenCalledWith(expect.anything(), '12345678901')
    expect(mockRepo.txCreate).not.toHaveBeenCalled()
    expect(mockEventBus.publish).not.toHaveBeenCalled()
  })

  it('should auto-calculate cnhStatus as "Em dia" when valid', async () => {
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + 60) // 60 days in the future

    const mockDriverWithValidCNH = { ...mockDriver, cnhStatus: 'Em dia' as const }
    mockRepo.txCreate = mock(async (ctx, input) => mockDriverWithValidCNH)

    const input = {
      name: 'João Silva',
      cpf: '12345678909',
      cnh: '12345678901',
      cnhCategory: 'AB' as const,
      cnhValidUntil: futureDate,
    }

    const result = await useCase.execute(input)

    expect(result.cnhStatus).toBe('Em dia')
    expect(mockRepo.txCreate).toHaveBeenCalled()
  })

  it('should auto-calculate cnhStatus as "Vencido" when expired', async () => {
    const pastDate = new Date()
    pastDate.setDate(pastDate.getDate() - 10) // 10 days in the past

    const mockDriverWithExpiredCNH = { ...mockDriver, cnhStatus: 'Vencido' as const }
    mockRepo.txCreate = mock(async (ctx, input) => mockDriverWithExpiredCNH)

    const input = {
      name: 'João Silva',
      cpf: '12345678909',
      cnh: '12345678901',
      cnhCategory: 'AB' as const,
      cnhValidUntil: pastDate,
    }

    const result = await useCase.execute(input)

    expect(result.cnhStatus).toBe('Vencido')
    expect(mockRepo.txCreate).toHaveBeenCalled()
  })
})
