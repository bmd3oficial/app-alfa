import { SupplierNotFoundError } from '../../domain/errors/supplier.errors'
import type { Supplier } from '../../domain/supplier.entity'
import type { SupplierRepository } from '../../domain/supplier.repository'

export interface ToggleSupplierActiveInput {
  supplierId: number
}

export class ToggleSupplierActiveUseCase {
  constructor(private readonly supplierRepository: SupplierRepository) {}

  async execute(input: ToggleSupplierActiveInput): Promise<Supplier> {
    const supplier = await this.supplierRepository.toggleActive(input.supplierId)

    if (!supplier) {
      throw new SupplierNotFoundError(input.supplierId)
    }

    return supplier
  }
}
