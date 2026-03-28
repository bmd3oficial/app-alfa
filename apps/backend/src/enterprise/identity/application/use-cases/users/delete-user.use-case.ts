import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import { createUserDeletedEvent } from '@/enterprise/identity/domain/events/user-deleted.event'
import type { UserRepository } from '@/enterprise/identity/domain/user.repository'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface DeleteUserUseCaseInput {
  userId: string
}

export interface DeleteUserUseCaseOutput {
  deleted: boolean
  userId: string
}

export class DeleteUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: DeleteUserUseCaseInput): Promise<DeleteUserUseCaseOutput> {
    return this.uow.transaction(async (ctx) => {
      const existingUser = await this.userRepository.txFindById(ctx, input.userId)
      if (!existingUser) {
        throw new UserNotFoundError(input.userId)
      }

      const deleted = await this.userRepository.txDelete(ctx, input.userId)

      if (deleted) {
        await this.eventBus.publish(
          createUserDeletedEvent({
            userId: input.userId,
            email: existingUser.email,
            name: existingUser.name,
          })
        )
      }

      return {
        deleted,
        userId: input.userId,
      }
    })
  }
}
