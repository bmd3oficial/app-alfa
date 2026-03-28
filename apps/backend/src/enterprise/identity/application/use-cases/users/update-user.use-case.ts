import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import { createUserUpdatedEvent } from '@/enterprise/identity/domain/events/user-updated.event'
import type { UpdateUserInput, UserRepository } from '@/enterprise/identity/domain/user.repository'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface UpdateUserUseCaseInput {
  userId: string
  data: UpdateUserInput
}

/**
 * Updates a user in a single query leveraging the database UNIQUE(email) constraint.
 *
 * Previous implementation used 3 sequential queries:
 *   1. SELECT (check user exists)
 *   2. SELECT (check email uniqueness)
 *   3. UPDATE
 *
 * Now uses 1 query: UPDATE ... WHERE id = $1 RETURNING *
 *   - If user doesn't exist: returns null -> UserNotFoundError
 *   - If email conflicts: DB throws unique_violation (23505) -> UserEmailAlreadyExistsError
 *     (handled in the repository adapter layer)
 */
export class UpdateUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: UpdateUserUseCaseInput) {
    return this.uow.transaction(async (ctx) => {
      const updatedUser = await this.userRepository.txUpdate(ctx, input.userId, input.data)
      if (!updatedUser) {
        throw new UserNotFoundError(input.userId)
      }

      await this.eventBus.publish(
        createUserUpdatedEvent({
          userId: updatedUser.id,
          changes: input.data,
        })
      )

      return updatedUser
    })
  }
}
