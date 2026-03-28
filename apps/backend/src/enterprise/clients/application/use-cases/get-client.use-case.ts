import type { Client } from '../../domain/client.entity'
import type { ClientRepository } from '../../domain/client.repository'
import { ClientNotFoundError } from '../../domain/errors/client.errors'

export interface GetClientInput {
  clientId: number
}

export class GetClientUseCase {
  constructor(private readonly clientRepository: ClientRepository) {}

  async execute(input: GetClientInput): Promise<Client> {
    const client = await this.clientRepository.findById(input.clientId)

    if (!client) {
      throw new ClientNotFoundError(input.clientId)
    }

    return client
  }
}
