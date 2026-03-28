import { UserEmailAlreadyExistsError } from '@/enterprise/identity/domain/errors/user.errors'
import { createUserCreatedEvent } from '@/enterprise/identity/domain/events/user-created.event'
import type {
  CreateUserInput,
  User,
  UserRepository,
} from '@/enterprise/identity/domain/user.repository'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface CreateUserUseCaseInput {
  name: string
  email: string
  emailVerified?: boolean
  image?: string | null
}

export class CreateUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly uow: UnitOfWork,
    private readonly eventBus: EventBus
  ) {}

  async execute(input: CreateUserUseCaseInput): Promise<User> {
    return this.uow.transaction(async (ctx) => {
      const existingUser = await this.userRepository.txFindByEmail(ctx, input.email)
      if (existingUser) {
        throw new UserEmailAlreadyExistsError(input.email)
      }

      const createInput: CreateUserInput = {
        name: input.name,
        email: input.email,
        emailVerified: input.emailVerified ?? false,
        image: input.image ?? null,
      }

      const createdUser = await this.userRepository.txCreate(ctx, createInput)

      await this.eventBus.publish(
        createUserCreatedEvent({
          userId: createdUser.id,
          email: createdUser.email,
          name: createdUser.name,
        })
      )

      return createdUser
    })
  }
}
