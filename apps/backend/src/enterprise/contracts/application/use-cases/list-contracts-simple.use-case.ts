import type { ContractSimple } from '../../domain/contract.entity'
import type { ContractRepository } from '../../domain/contract.repository'

/**
 * Use case for listing contracts with minimal fields.
 * Intended for dropdown/select components.
 */
export class ListContractsSimpleUseCase {
  constructor(private readonly contractRepository: ContractRepository) {}

  async execute(): Promise<ContractSimple[]> {
    return this.contractRepository.findAllSimple()
  }
}
