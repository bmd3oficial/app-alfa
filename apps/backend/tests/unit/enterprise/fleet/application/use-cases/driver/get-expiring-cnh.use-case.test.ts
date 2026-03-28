import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { GetExpiringCnhUseCase } from '@/enterprise/fleet/application/use-cases/driver/get-expiring-cnh.use-case'
import type { Driver } from '@/enterprise/fleet/domain/driver/driver.entity'
import type { DriverRepository } from '@/enterprise/fleet/domain/driver/driver.repository'

describe('GetExpiringCnhUseCase (Unit)', () => {
  let useCase: GetExpiringCnhUseCase
  let mockRepo: DriverRepository

  const mockDrivers: Driver[] = [
    {
      id: '1',
      name: 'João Silva',
      cpf: '12345678909',
      cnh: '12345678901',
      cnhCategory: 'AB',
      cnhValidUntil: new Date('2025-03-15'),
      cnhStatus: 'Vence em 30 dias',
      phone: '11999999999',
      email: 'joao@example.com',
      status: 'Ativo',
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: undefined,
    },
  ]

  beforeEach(() => {
    mockRepo = {
      findExpiringCnh: mock(async () => mockDrivers),
    } as unknown as DriverRepository

    useCase = new GetExpiringCnhUseCase(mockRepo)
  })

  it('should get expiring CNHs with default 30 days', async () => {
    const result = await useCase.execute({ daysUntilExpiration: 30 })

    expect(result).toEqual(mockDrivers)
    expect(mockRepo.findExpiringCnh).toHaveBeenCalledWith(30)
  })
})
