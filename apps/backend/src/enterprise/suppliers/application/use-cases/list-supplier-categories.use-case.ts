import type { SupplierCategory } from '../../domain/supplier.entity'
import type { SupplierRepository } from '../../domain/supplier.repository'

export class ListSupplierCategoriesUseCase {
  constructor(private readonly supplierRepository: SupplierRepository) {}

  async execute(): Promise<SupplierCategory[]> {
    return this.supplierRepository.getCategories()
  }
}
