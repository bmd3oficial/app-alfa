import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { GetSupplyUseCase } from '@/enterprise/fleet/application/use-cases/supply/get-supply.use-case'
import { SupplyNotFoundError } from '@/enterprise/fleet/domain/supply/errors/supply-not-found.error'
import type { Supply } from '@/enterprise/fleet/domain/supply/supply.entity'
import type { SupplyRepository } from '@/enterprise/fleet/domain/supply/supply.repository'

describe('GetSupplyUseCase (Unit)', () => {
  let useCase: GetSupplyUseCase
  let mockRepository: SupplyRepository

  const mockSupply: Supply = {
    id: 1,
    supplierName: 'Posto A',
    suppliedAt: new Date('2026-02-11T09:00:00.000Z'),
    vehiclePlate: 'ABC-1234',
    driverName: 'João',
    odometer: '1200',
    clientName: 'Cliente A',
    costCenterId: null,
    attachments: null,
    notes: null,
    status: 'Ativo',
    createdAt: new Date('2026-02-11T09:00:00.000Z'),
    updatedAt: new Date('2026-02-11T09:00:00.000Z'),
  }

  beforeEach(() => {
    mockRepository = {
      findById: mock(async () => mockSupply),
    } as unknown as SupplyRepository

    useCase = new GetSupplyUseCase(mockRepository)
  })

  it('should return supply by id', async () => {
    const result = await useCase.execute({ supplyId: 1 })

    expect(result).toEqual(mockSupply)
    expect(mockRepository.findById).toHaveBeenCalledWith(1)
  })

  it('should throw when supply does not exist', async () => {
    mockRepository.findById = mock(async () => null)

    await expect(useCase.execute({ supplyId: 999 })).rejects.toThrow(SupplyNotFoundError)
  })
})
