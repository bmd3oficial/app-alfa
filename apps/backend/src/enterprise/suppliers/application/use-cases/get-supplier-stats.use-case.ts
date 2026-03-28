import { SupplierNotFoundError } from '../../domain/errors/supplier.errors'
import type { SupplierStats } from '../../domain/supplier.entity'
import type { SupplierRepository } from '../../domain/supplier.repository'

export interface GetSupplierStatsInput {
  supplierId: number
}

export class GetSupplierStatsUseCase {
  constructor(private readonly supplierRepository: SupplierRepository) {}

  async execute(input: GetSupplierStatsInput): Promise<SupplierStats> {
    const stats = await this.supplierRepository.getStats(input.supplierId)

    if (!stats) {
      throw new SupplierNotFoundError(input.supplierId)
    }

    return stats
  }
}
