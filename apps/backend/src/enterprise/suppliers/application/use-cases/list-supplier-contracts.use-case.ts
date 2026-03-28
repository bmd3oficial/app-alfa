import type { ListSupplierContractsResult } from '../../domain/supplier-contract.entity'
import type { SupplierContractRepository } from '../../domain/supplier-contract.repository'

export interface ListSupplierContractsInput {
  supplierId?: number
  status?: 'Ativo' | 'Inativo' | 'Suspenso' | 'Encerrado'
  limit?: number
  offset?: number
}

export class ListSupplierContractsUseCase {
  constructor(private readonly repository: SupplierContractRepository) {}

  async execute(input: ListSupplierContractsInput = {}): Promise<ListSupplierContractsResult> {
    return this.repository.findAll({
      supplierId: input.supplierId,
      status: input.status,
      limit: input.limit ?? 50,
      offset: input.offset ?? 0,
    })
  }
}
