import type { ClientStats } from '../../domain/client.entity'
import type { ClientRepository } from '../../domain/client.repository'
import { ClientNotFoundError } from '../../domain/errors/client.errors'

export interface GetClientStatsInput {
  clientId: number
}

export class GetClientStatsUseCase {
  constructor(private readonly clientRepository: ClientRepository) {}

  async execute(input: GetClientStatsInput): Promise<ClientStats> {
    const stats = await this.clientRepository.getStats(input.clientId)

    if (!stats) {
      throw new ClientNotFoundError(input.clientId)
    }

    return stats
  }
}
