import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import type {
  PermissionGroupWithPermissions,
  PermissionInfo,
  UserRepository,
  UserWithPermissions,
} from '@/enterprise/identity/domain/user.repository'

export interface GetCurrentUserInput {
  userId: string
}

export type { PermissionInfo, PermissionGroupWithPermissions as PermissionGroupInfo }

export type CurrentUserOutput = UserWithPermissions

export class GetCurrentUserUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(input: GetCurrentUserInput): Promise<CurrentUserOutput> {
    const user = await this.userRepository.findByIdWithPermissions(input.userId)

    if (!user) {
      throw new UserNotFoundError(input.userId)
    }

    return user
  }
}
