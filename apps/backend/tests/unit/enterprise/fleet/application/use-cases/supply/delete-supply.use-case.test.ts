import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { DeleteSupplyUseCase } from '@/enterprise/fleet/application/use-cases/supply/delete-supply.use-case'
import { SupplyNotFoundError } from '@/enterprise/fleet/domain/supply/errors/supply-not-found.error'
import type { Supply } from '@/enterprise/fleet/domain/supply/supply.entity'
import type { SupplyRepository } from '@/enterprise/fleet/domain/supply/supply.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

describe('DeleteSupplyUseCase (Unit)', () => {
  let useCase: DeleteSupplyUseCase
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

  beforeEach(() => {
    mockRepository = {
      txFindById: mock(async () => existingSupply),
      txDelete: mock(async () => {}),
    } as unknown as SupplyRepository

    mockUow = {
      transaction: mock(async (fn) => fn({})),
    } as unknown as UnitOfWork

    useCase = new DeleteSupplyUseCase(mockUow, mockRepository)
  })

  it('should delete supply when it exists', async () => {
    await useCase.execute({ supplyId: 1 })

    expect(mockRepository.txFindById).toHaveBeenCalledWith(expect.anything(), 1)
    expect(mockRepository.txDelete).toHaveBeenCalledWith(expect.anything(), 1)
  })

  it('should throw when supply does not exist', async () => {
    mockRepository.txFindById = mock(async () => null)

    await expect(useCase.execute({ supplyId: 999 })).rejects.toThrow(SupplyNotFoundError)
    expect(mockRepository.txDelete).not.toHaveBeenCalled()
  })
})
