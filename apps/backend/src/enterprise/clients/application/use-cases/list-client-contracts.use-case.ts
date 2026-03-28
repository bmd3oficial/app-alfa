import type { ClientContract } from '../../domain/client.entity'
import type { ClientRepository } from '../../domain/client.repository'
import { ClientNotFoundError } from '../../domain/errors/client.errors'

export interface ListClientContractsInput {
  clientId: number
}

export class ListClientContractsUseCase {
  constructor(private readonly clientRepository: ClientRepository) {}

  async execute(input: ListClientContractsInput): Promise<ClientContract[]> {
    const client = await this.clientRepository.findById(input.clientId)
    if (!client) {
      throw new ClientNotFoundError(input.clientId)
    }

    return this.clientRepository.getContracts(input.clientId)
  }
}
