import type { Supplier, SupplierStatus } from '../../domain/supplier.entity'
import type { SupplierRepository } from '../../domain/supplier.repository'

export interface ListSuppliersInput {
  limit?: number
  offset?: number
  search?: string
  status?: SupplierStatus
  category?: string
  /** @deprecated Temporary alias for compatibility during migration. */
  categoria?: string
}

export interface ListSuppliersOutput {
  suppliers: Supplier[]
  total: number
}

export class ListSuppliersUseCase {
  constructor(private readonly supplierRepository: SupplierRepository) {}

  async execute(input: ListSuppliersInput): Promise<ListSuppliersOutput> {
    const category = input.category ?? input.categoria
    const [suppliers, total] = await Promise.all([
      this.supplierRepository.findAll({
        limit: input.limit,
        offset: input.offset,
        search: input.search,
        status: input.status,
        category,
      }),
      this.supplierRepository.count({
        search: input.search,
        status: input.status,
        category,
      }),
    ])

    return { suppliers, total }
  }
}
