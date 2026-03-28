import {
  PermissionGroupNotFoundError,
  PermissionsNotFoundError,
} from '@/enterprise/identity/domain/errors/permission-group.errors'
import type { PermissionRepository } from '@/enterprise/identity/domain/permission.repository'
import type { PermissionGroupWithPermissions } from '@/enterprise/identity/domain/permission-group.entity'
import type { PermissionGroupRepository } from '@/enterprise/identity/domain/permission-group.repository'
import type { UserRepository } from '@/enterprise/identity/domain/user.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { PermissionCacheInvalidatorPort } from '../../ports/permission-cache-invalidator.port'

export interface SetGroupPermissionsInput {
  groupId: number
  permissionIds: number[]
}

export class SetGroupPermissionsUseCase {
  constructor(
    private readonly permissionGroupRepository: PermissionGroupRepository,
    private readonly permissionRepository: PermissionRepository,
    private readonly userRepository: UserRepository,
    private readonly uow: UnitOfWork,
    private readonly permissionCacheInvalidator: PermissionCacheInvalidatorPort
  ) {}

  async execute(input: SetGroupPermissionsInput): Promise<PermissionGroupWithPermissions> {
    return this.uow.transaction(async (ctx) => {
      const existingGroup = await this.permissionGroupRepository.txFindById(ctx, input.groupId)
      if (!existingGroup) {
        throw new PermissionGroupNotFoundError(input.groupId)
      }

      // Batch validation: fetch all permissions in a single query within the transaction
      if (input.permissionIds.length > 0) {
        const foundPermissions = await this.permissionRepository.txFindByIds(
          ctx,
          input.permissionIds
        )
        const foundIds = new Set(foundPermissions.map((p) => p.id))
        const missingIds = input.permissionIds.filter((id) => !foundIds.has(id))

        if (missingIds.length > 0) {
          throw new PermissionsNotFoundError(missingIds)
        }
      }

      // Get all users in the group BEFORE making changes (for cache invalidation)
      const userIdsInGroup = await this.userRepository.txGetUserIdsByGroupId(ctx, input.groupId)

      await this.permissionGroupRepository.txSetPermissions(ctx, input.groupId, input.permissionIds)

      // Read the updated group within the same transaction
      const updatedGroup = await this.permissionGroupRepository.txFindByIdWithPermissions(
        ctx,
        input.groupId
      )
      if (!updatedGroup) {
        throw new PermissionGroupNotFoundError(input.groupId)
      }

      // Invalidate permission cache for all users in the group
      for (const userId of userIdsInGroup) {
        this.permissionCacheInvalidator.invalidateByUserId(userId)
      }

      return updatedGroup
    })
  }
}
