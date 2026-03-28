import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { ClientRepository } from '../../domain/client.repository'
import { ClientNotFoundError } from '../../domain/errors/client.errors'
import { createClientDeletedEvent } from '../../domain/events/client-deleted.event'

export interface DeleteClientInput {
  clientId: number
}

export interface DeleteClientOutput {
  deleted: boolean
  clientId: number
}

export class DeleteClientUseCase {
  constructor(
    private readonly clientRepository: ClientRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  /**
   * Performs a soft delete by setting the client status to 'Inativo'.
   * This preserves data integrity for related records (contracts, etc.).
   */
  async execute(input: DeleteClientInput): Promise<DeleteClientOutput> {
    return this.uow.transaction(async (ctx) => {
      const existingClient = await this.clientRepository.txFindById(ctx, input.clientId)
      if (!existingClient) {
        throw new ClientNotFoundError(input.clientId)
      }

      const deleted = await this.clientRepository.txSoftDelete(ctx, input.clientId)

      await this.eventBus.publish(
        createClientDeletedEvent({
          clientId: input.clientId,
          companyName: existingClient.companyName ?? null,
        })
      )

      return {
        deleted,
        clientId: input.clientId,
      }
    })
  }
}
