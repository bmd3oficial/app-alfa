import { PermissionGroupNotFoundError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import type { PermissionGroupRepository } from '@/enterprise/identity/domain/permission-group.repository'
import type { UserRepository } from '@/enterprise/identity/domain/user.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { PermissionCacheInvalidatorPort } from '../../ports/permission-cache-invalidator.port'

export interface DeletePermissionGroupInput {
  groupId: number
}

export interface DeletePermissionGroupOutput {
  deleted: boolean
  groupId: number
}

export class DeletePermissionGroupUseCase {
  constructor(
    private readonly permissionGroupRepository: PermissionGroupRepository,
    private readonly userRepository: UserRepository,
    private readonly uow: UnitOfWork,
    private readonly permissionCacheInvalidator: PermissionCacheInvalidatorPort
  ) {}

  async execute(input: DeletePermissionGroupInput): Promise<DeletePermissionGroupOutput> {
    return this.uow.transaction(async (ctx) => {
      const existingGroup = await this.permissionGroupRepository.txFindById(ctx, input.groupId)
      if (!existingGroup) {
        throw new PermissionGroupNotFoundError(input.groupId)
      }

      // Get all users in this group BEFORE deletion (they will lose these permissions)
      const userIdsInGroup = await this.userRepository.txGetUserIdsByGroupId(ctx, input.groupId)

      const deleted = await this.permissionGroupRepository.txDelete(ctx, input.groupId)

      // Invalidate cache for all affected users
      for (const userId of userIdsInGroup) {
        this.permissionCacheInvalidator.invalidateByUserId(userId)
      }

      return {
        deleted,
        groupId: input.groupId,
      }
    })
  }
}
