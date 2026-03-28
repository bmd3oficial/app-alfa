import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UpdateSupplyUseCase } from '@/enterprise/fleet/application/use-cases/supply/update-supply.use-case'
import { SupplyNotFoundError } from '@/enterprise/fleet/domain/supply/errors/supply-not-found.error'
import type { Supply } from '@/enterprise/fleet/domain/supply/supply.entity'
import type { SupplyRepository } from '@/enterprise/fleet/domain/supply/supply.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import { ValidationError } from '@/shared/errors/domain-error'

describe('UpdateSupplyUseCase (Unit)', () => {
  let useCase: UpdateSupplyUseCase
  let mockRepository: SupplyRepository
  let mockUow: UnitOfWork

  const existingSupply: Supply = {
    id: 1,
    supplierName: 'Posto A',
    suppliedAt: new Date('2026-02-11T09:00:00.000Z'),
    vehiclePlate: 'ABC-1234',
    driverName: 'João',
    odometer: '1000',
    clientName: 'Cliente A',
    costCenterId: null,
    attachments: null,
    notes: null,
    status: 'Ativo',
    createdAt: new Date('2026-02-11T09:00:00.000Z'),
    updatedAt: new Date('2026-02-11T09:00:00.000Z'),
  }

  const updatedSupply: Supply = {
    ...existingSupply,
    odometer: '1250',
    notes: 'Atualizado',
  }

  beforeEach(() => {
    mockRepository = {
      txFindById: mock(async () => existingSupply),
      txUpdate: mock(async () => updatedSupply),
    } as unknown as SupplyRepository

    mockUow = {
      transaction: mock(async (fn) => fn({})),
    } as unknown as UnitOfWork

    useCase = new UpdateSupplyUseCase(mockUow, mockRepository)
  })

  it('should update supply successfully', async () => {
    const result = await useCase.execute({
      supplyId: 1,
      data: {
        odometer: '1250',
        notes: 'Atualizado',
      },
    })

    expect(result).toEqual(updatedSupply)
    expect(mockRepository.txFindById).toHaveBeenCalledWith(expect.anything(), 1)
    expect(mockRepository.txUpdate).toHaveBeenCalledWith(expect.anything(), 1, {
      odometer: '1250',
      notes: 'Atualizado',
    })
  })

  it('should throw not found when supply does not exist', async () => {
    mockRepository.txFindById = mock(async () => null)

    await expect(
      useCase.execute({
        supplyId: 999,
        data: { odometer: '9999' },
      })
    ).rejects.toThrow(SupplyNotFoundError)
  })

  it('should throw validation error for invalid date', async () => {
    await expect(
      useCase.execute({
        supplyId: 1,
        data: { suppliedAt: new Date('invalid') },
      })
    ).rejects.toThrow(ValidationError)
  })
})
