import { describe, expect, it } from 'bun:test'
import { DeleteSupplierContractUseCase } from '@/enterprise/suppliers/application/use-cases/delete-supplier-contract.use-case'
import { SupplierContractNotFoundError } from '@/enterprise/suppliers/domain/errors/supplier.errors'
import type { SupplierContractRepository } from '@/enterprise/suppliers/domain/supplier-contract.repository'

describe('DeleteSupplierContractUseCase', () => {
  it('returns { deleted: true } when contract is deleted successfully', async () => {
    const repository = {
      delete: async (id: number) => id === 1,
    } as unknown as SupplierContractRepository

    const useCase = new DeleteSupplierContractUseCase(repository)
    const result = await useCase.execute({ contractId: 1 })

    expect(result).toEqual({ deleted: true })
  })

  it('throws SupplierContractNotFoundError when contract does not exist', async () => {
    const repository = {
      delete: async () => false,
    } as unknown as SupplierContractRepository

    const useCase = new DeleteSupplierContractUseCase(repository)

    await expect(useCase.execute({ contractId: 999 })).rejects.toBeInstanceOf(
      SupplierContractNotFoundError
    )
  })
})
