import type { UserRepository } from '@/enterprise/identity/domain/user.repository'

export interface ListUsersInput {
  limit?: number
  offset?: number
}

export class ListUsersUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(input: ListUsersInput = {}) {
    return this.userRepository.findAll({
      limit: input.limit ?? 20,
      offset: input.offset ?? 0,
    })
  }
}
