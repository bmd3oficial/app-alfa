import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { GetDriverUseCase } from '@/enterprise/fleet/application/use-cases/driver/get-driver.use-case'
import type { Driver } from '@/enterprise/fleet/domain/driver/driver.entity'
import type { DriverRepository } from '@/enterprise/fleet/domain/driver/driver.repository'
import { DriverNotFoundError } from '@/enterprise/fleet/domain/driver/errors/driver-not-found.error'

describe('GetDriverUseCase (Unit)', () => {
  let useCase: GetDriverUseCase
  let mockRepo: DriverRepository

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
      findById: mock(async () => mockDriver),
    } as unknown as DriverRepository

    useCase = new GetDriverUseCase(mockRepo)
  })

  it('should get driver by ID successfully', async () => {
    const result = await useCase.execute({ driverId: '1' })

    expect(result).toEqual(mockDriver)
    expect(mockRepo.findById).toHaveBeenCalledWith('1')
  })

  it('should throw DriverNotFoundError when driver does not exist', async () => {
    mockRepo.findById = mock(async () => null)

    await expect(useCase.execute({ driverId: '999' })).rejects.toThrow(DriverNotFoundError)
    expect(mockRepo.findById).toHaveBeenCalledWith('999')
  })
})
