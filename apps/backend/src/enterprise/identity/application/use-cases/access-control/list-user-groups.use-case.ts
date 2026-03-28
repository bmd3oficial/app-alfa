import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import type { PermissionGroup } from '@/enterprise/identity/domain/permission-group.entity'
import type { UserRepository } from '@/enterprise/identity/domain/user.repository'

export interface ListUserGroupsInput {
  userId: string
}

export class ListUserGroupsUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(input: ListUserGroupsInput): Promise<PermissionGroup[]> {
    // Fetch groups first -- if non-empty, user definitely exists (saves 1 query)
    const groups = await this.userRepository.getUserGroups(input.userId)
    if (groups.length > 0) {
      return groups
    }

    // Empty result: verify user exists to distinguish "no groups" from "user not found"
    const user = await this.userRepository.findById(input.userId)
    if (!user) {
      throw new UserNotFoundError(input.userId)
    }

    return groups
  }
}
