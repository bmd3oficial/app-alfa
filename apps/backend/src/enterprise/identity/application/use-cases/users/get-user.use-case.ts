import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import type { UserRepository } from '@/enterprise/identity/domain/user.repository'

export interface GetUserInput {
  userId: string
}

export class GetUserUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(input: GetUserInput) {
    const user = await this.userRepository.findById(input.userId)

    if (!user) {
      throw new UserNotFoundError(input.userId)
    }

    return user
  }
}
