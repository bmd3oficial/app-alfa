import type { ContractStatus, ContractWithClient } from '../../domain/contract.entity'
import type { ContractRepository } from '../../domain/contract.repository'

export interface ListContractsInput {
  limit?: number
  offset?: number
  search?: string
  status?: ContractStatus
  clientId?: number
}

export interface ListContractsOutput {
  contracts: ContractWithClient[]
  total: number
}

export class ListContractsUseCase {
  constructor(private readonly contractRepository: ContractRepository) {}

  async execute(input: ListContractsInput): Promise<ListContractsOutput> {
    const [contracts, total] = await Promise.all([
      this.contractRepository.findAll({
        limit: input.limit,
        offset: input.offset,
        search: input.search,
        status: input.status,
        clientId: input.clientId,
      }),
      this.contractRepository.count({
        search: input.search,
        status: input.status,
        clientId: input.clientId,
      }),
    ])

    return { contracts, total }
  }
}
