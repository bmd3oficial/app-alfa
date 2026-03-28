import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { ListDriversUseCase } from '@/enterprise/fleet/application/use-cases/driver/list-drivers.use-case'
import type { Driver } from '@/enterprise/fleet/domain/driver/driver.entity'
import type { DriverRepository } from '@/enterprise/fleet/domain/driver/driver.repository'

describe('ListDriversUseCase (Unit)', () => {
  let useCase: ListDriversUseCase
  let mockRepo: DriverRepository

  const mockDrivers: Driver[] = [
    {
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
    },
    {
      id: '2',
      name: 'Maria Santos',
      cpf: '98765432100',
      cnh: '98765432109',
      cnhCategory: 'D',
      cnhValidUntil: new Date('2026-06-30'),
      cnhStatus: 'Em dia',
      phone: '11888888888',
      email: 'maria@example.com',
      status: 'Ativo',
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: undefined,
    },
  ]

  beforeEach(() => {
    mockRepo = {
      findMany: mock(async () => mockDrivers),
    } as unknown as DriverRepository

    useCase = new ListDriversUseCase(mockRepo)
  })

  it('should list drivers with filters', async () => {
    const filters = {
      status: 'Ativo' as const,
      cnhCategory: 'AB' as const,
      cnhStatus: 'Em dia' as const,
    }

    const result = await useCase.execute(filters)

    expect(result).toEqual(mockDrivers)
    expect(mockRepo.findMany).toHaveBeenCalledWith(filters)
  })
})
