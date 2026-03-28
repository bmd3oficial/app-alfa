import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { CreateSupplyUseCase } from '@/enterprise/fleet/application/use-cases/supply/create-supply.use-case'
import type { Supply } from '@/enterprise/fleet/domain/supply/supply.entity'
import type { SupplyRepository } from '@/enterprise/fleet/domain/supply/supply.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { ValidationError } from '@/shared/errors/domain-error'

describe('CreateSupplyUseCase (Unit)', () => {
  let useCase: CreateSupplyUseCase
  let mockRepository: SupplyRepository
  let mockUow: UnitOfWork

  const createdSupply: Supply = {
    id: 1,
    supplierName: 'Posto Centro',
    suppliedAt: new Date('2026-02-11T08:00:00.000Z'),
    vehiclePlate: 'ABC-1234',
    driverName: 'João',
    odometer: '1100',
    clientName: 'Cliente A',
    costCenterId: 'CC-01',
    attachments: null,
    notes: 'Completo',
    status: 'Ativo',
    createdAt: new Date('2026-02-11T08:00:00.000Z'),
    updatedAt: new Date('2026-02-11T08:00:00.000Z'),
  }

  beforeEach(() => {
    mockRepository = {
      txCreate: mock(async () => createdSupply),
    } as unknown as SupplyRepository

    mockUow = {
      transaction: mock(async (fn) => fn({})),
    } as unknown as UnitOfWork

    useCase = new CreateSupplyUseCase(mockUow, mockRepository)
  })

  it('should create supply successfully', async () => {
    const result = await useCase.execute({
      supplierName: 'Posto Centro',
      suppliedAt: new Date('2026-02-11T08:00:00.000Z'),
      vehiclePlate: 'ABC-1234',
      driverName: 'João',
      odometer: '1100',
      clientName: 'Cliente A',
      costCenterId: 'CC-01',
      attachments: null,
      notes: 'Completo',
      status: 'Ativo',
    })

    expect(result).toEqual(createdSupply)
    expect(mockUow.transaction).toHaveBeenCalledTimes(1)
    expect(mockRepository.txCreate).toHaveBeenCalledTimes(1)
  })

  it('should throw validation error for invalid date', async () => {
    await expect(
      useCase.execute({
        supplierName: 'Posto Centro',
        suppliedAt: new Date('invalid'),
        vehiclePlate: 'ABC-1234',
        driverName: 'João',
        odometer: '1100',
      })
    ).rejects.toThrow(ValidationError)

    expect(mockRepository.txCreate).not.toHaveBeenCalled()
  })
})
