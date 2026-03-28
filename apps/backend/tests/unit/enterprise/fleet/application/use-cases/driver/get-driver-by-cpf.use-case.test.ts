import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { GetDriverByCpfUseCase } from '@/enterprise/fleet/application/use-cases/driver/get-driver-by-cpf.use-case'
import type { Driver } from '@/enterprise/fleet/domain/driver/driver.entity'
import type { DriverRepository } from '@/enterprise/fleet/domain/driver/driver.repository'
import { DriverNotFoundError } from '@/enterprise/fleet/domain/driver/errors/driver-not-found.error'

describe('GetDriverByCpfUseCase (Unit)', () => {
  let useCase: GetDriverByCpfUseCase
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
      findByCpf: mock(async () => mockDriver),
    } as unknown as DriverRepository

    useCase = new GetDriverByCpfUseCase(mockRepo)
  })

  it('should get driver by CPF successfully', async () => {
    const result = await useCase.execute({ cpf: '12345678909' })

    expect(result).toEqual(mockDriver)
    expect(mockRepo.findByCpf).toHaveBeenCalledWith('12345678909')
  })

  it('should throw DriverNotFoundError when driver not found', async () => {
    mockRepo.findByCpf = mock(async () => null)

    await expect(useCase.execute({ cpf: '99999999999' })).rejects.toThrow(DriverNotFoundError)
    expect(mockRepo.findByCpf).toHaveBeenCalledWith('99999999999')
  })
})
