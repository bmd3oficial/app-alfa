import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { ListSuppliesUseCase } from '@/enterprise/fleet/application/use-cases/supply/list-supplies.use-case'
import type { Supply } from '@/enterprise/fleet/domain/supply/supply.entity'
import type { SupplyRepository } from '@/enterprise/fleet/domain/supply/supply.repository'

describe('ListSuppliesUseCase (Unit)', () => {
  let useCase: ListSuppliesUseCase
  let mockRepository: SupplyRepository

  const mockSupplies: Supply[] = [
    {
      id: 1,
      supplierName: 'Posto A',
      suppliedAt: new Date('2026-02-10T10:00:00.000Z'),
      vehiclePlate: 'ABC-1234',
      driverName: 'João',
      odometer: '1000',
      clientName: 'Cliente A',
      costCenterId: 'CC-01',
      attachments: null,
      notes: null,
      status: 'Ativo',
      createdAt: new Date('2026-02-10T10:00:00.000Z'),
      updatedAt: new Date('2026-02-10T10:00:00.000Z'),
    },
    {
      id: 2,
      supplierName: 'Posto B',
      suppliedAt: new Date('2026-02-10T12:00:00.000Z'),
      vehiclePlate: 'DEF-5678',
      driverName: 'Maria',
      odometer: '2500',
      clientName: 'Cliente B',
      costCenterId: null,
      attachments: null,
      notes: 'Abastecimento completo',
      status: 'Ativo',
      createdAt: new Date('2026-02-10T12:00:00.000Z'),
      updatedAt: new Date('2026-02-10T12:00:00.000Z'),
    },
  ]

  beforeEach(() => {
    mockRepository = {
      findMany: mock(async () => mockSupplies),
    } as unknown as SupplyRepository

    useCase = new ListSuppliesUseCase(mockRepository)
  })

  it('should list supplies with default filters', async () => {
    const result = await useCase.execute({})

    expect(result.supplies).toEqual(mockSupplies)
    expect(mockRepository.findMany).toHaveBeenCalledWith({
      status: undefined,
      search: undefined,
      limit: undefined,
      offset: undefined,
    })
  })

  it('should list supplies with provided filters', async () => {
    await useCase.execute({
      status: 'Ativo',
      search: 'ABC-1234',
      limit: 10,
      offset: 20,
    })

    expect(mockRepository.findMany).toHaveBeenCalledWith({
      status: 'Ativo',
      search: 'ABC-1234',
      limit: 10,
      offset: 20,
    })
  })
})
