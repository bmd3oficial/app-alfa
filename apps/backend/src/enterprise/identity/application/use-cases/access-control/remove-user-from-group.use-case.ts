import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import type { UserRepository } from '@/enterprise/identity/domain/user.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { PermissionCacheInvalidatorPort } from '../../ports/permission-cache-invalidator.port'

export interface RemoveUserFromGroupInput {
  userId: string
  groupId: number
}

export interface RemoveUserFromGroupOutput {
  removed: boolean
  userId: string
  groupId: number
}

export class RemoveUserFromGroupUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly uow: UnitOfWork,
    private readonly permissionCacheInvalidator: PermissionCacheInvalidatorPort
  ) {}

  async execute(input: RemoveUserFromGroupInput): Promise<RemoveUserFromGroupOutput> {
    return this.uow.transaction(async (ctx) => {
      const user = await this.userRepository.txFindById(ctx, input.userId)
      if (!user) {
        throw new UserNotFoundError(input.userId)
      }

      const removed = await this.userRepository.txRemoveUserFromGroup(
        ctx,
        input.userId,
        input.groupId
      )

      // Invalidate permission cache for the user (their permissions have changed)
      if (removed) {
        this.permissionCacheInvalidator.invalidateByUserId(input.userId)
      }

      return {
        removed,
        userId: input.userId,
        groupId: input.groupId,
      }
    })
  }
}
