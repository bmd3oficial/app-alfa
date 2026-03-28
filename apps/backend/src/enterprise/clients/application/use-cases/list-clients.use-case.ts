import type { Client, ClientStatus } from '../../domain/client.entity'
import type { ClientRepository } from '../../domain/client.repository'

export interface ListClientsInput {
  limit?: number
  offset?: number
  search?: string
  status?: ClientStatus
}

export interface ListClientsOutput {
  clients: Client[]
  total: number
}

export class ListClientsUseCase {
  constructor(private readonly clientRepository: ClientRepository) {}

  async execute(input: ListClientsInput): Promise<ListClientsOutput> {
    const [clients, total] = await Promise.all([
      this.clientRepository.findAll({
        limit: input.limit,
        offset: input.offset,
        search: input.search,
        status: input.status,
      }),
      this.clientRepository.count({
        search: input.search,
        status: input.status,
      }),
    ])

    return { clients, total }
  }
}
