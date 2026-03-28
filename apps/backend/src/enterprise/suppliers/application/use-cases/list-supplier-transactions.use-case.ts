import { SupplierNotFoundError } from '../../domain/errors/supplier.errors'
import type { SupplierTransaction } from '../../domain/supplier.entity'
import type { SupplierRepository } from '../../domain/supplier.repository'

export interface ListSupplierTransactionsInput {
  supplierId: number
}

export class ListSupplierTransactionsUseCase {
  constructor(private readonly supplierRepository: SupplierRepository) {}

  async execute(input: ListSupplierTransactionsInput): Promise<SupplierTransaction[]> {
    const supplier = await this.supplierRepository.findById(input.supplierId)
    if (!supplier) {
      throw new SupplierNotFoundError(input.supplierId)
    }

    return this.supplierRepository.getTransactions(input.supplierId)
  }
}
