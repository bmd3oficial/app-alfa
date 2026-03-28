import { SupplierContractNotFoundError } from '../../domain/errors/supplier.errors'
import type { SupplierContract } from '../../domain/supplier-contract.entity'
import type { SupplierContractRepository } from '../../domain/supplier-contract.repository'

export interface GetSupplierContractInput {
  contractId: number
}

export class GetSupplierContractUseCase {
  constructor(private readonly repository: SupplierContractRepository) {}

  async execute(input: GetSupplierContractInput): Promise<SupplierContract> {
    const contract = await this.repository.findById(input.contractId)

    if (!contract) {
      throw new SupplierContractNotFoundError(input.contractId)
    }

    return contract
  }
}
