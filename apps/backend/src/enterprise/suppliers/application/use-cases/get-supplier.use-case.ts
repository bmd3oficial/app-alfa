import { SupplierNotFoundError } from '../../domain/errors/supplier.errors'
import type { Supplier } from '../../domain/supplier.entity'
import type { SupplierRepository } from '../../domain/supplier.repository'

export interface GetSupplierInput {
  supplierId: number
}

export class GetSupplierUseCase {
  constructor(private readonly supplierRepository: SupplierRepository) {}

  async execute(input: GetSupplierInput): Promise<Supplier> {
    const supplier = await this.supplierRepository.findById(input.supplierId)

    if (!supplier) {
      throw new SupplierNotFoundError(input.supplierId)
    }

    return supplier
  }
}
