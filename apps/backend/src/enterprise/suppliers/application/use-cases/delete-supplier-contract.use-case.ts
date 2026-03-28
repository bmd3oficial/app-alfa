import { SupplierContractNotFoundError } from '../../domain/errors/supplier.errors'
import type { SupplierContractRepository } from '../../domain/supplier-contract.repository'

export interface DeleteSupplierContractInput {
  contractId: number
}

export class DeleteSupplierContractUseCase {
  constructor(private readonly repository: SupplierContractRepository) {}

  async execute(input: DeleteSupplierContractInput): Promise<{ deleted: boolean }> {
    const deleted = await this.repository.delete(input.contractId)

    if (!deleted) {
      throw new SupplierContractNotFoundError(input.contractId)
    }

    return { deleted: true }
  }
}
