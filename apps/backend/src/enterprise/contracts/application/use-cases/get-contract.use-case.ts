import type { ContractWithClient } from '../../domain/contract.entity'
import type { ContractRepository } from '../../domain/contract.repository'
import { ContractNotFoundError } from '../../domain/errors/contract.errors'
import { createContractId } from '../../domain/value-objects/contract-id'

export interface GetContractInput {
  contractId: number
}

export class GetContractUseCase {
  constructor(private readonly contractRepository: ContractRepository) {}

  async execute(input: GetContractInput): Promise<ContractWithClient> {
    const contractId = createContractId(input.contractId)
    const contract = await this.contractRepository.findByIdWithClient(contractId)

    if (!contract) {
      throw new ContractNotFoundError(input.contractId)
    }

    return contract
  }
}
