import {
  PermissionGroupNameAlreadyExistsError,
  PermissionGroupNotFoundError,
} from '@/enterprise/identity/domain/errors/permission-group.errors'
import type { PermissionGroup } from '@/enterprise/identity/domain/permission-group.entity'
import type { PermissionGroupRepository } from '@/enterprise/identity/domain/permission-group.repository'
import type { UserRepository } from '@/enterprise/identity/domain/user.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { PermissionCacheInvalidatorPort } from '../../ports/permission-cache-invalidator.port'

export interface UpdatePermissionGroupInput {
  groupId: number
  data: {
    name?: string
    description?: string | null
    active?: boolean
  }
}

export class UpdatePermissionGroupUseCase {
  constructor(
    private readonly permissionGroupRepository: PermissionGroupRepository,
    private readonly userRepository: UserRepository,
    private readonly uow: UnitOfWork,
    private readonly permissionCacheInvalidator: PermissionCacheInvalidatorPort
  ) {}

  async execute(input: UpdatePermissionGroupInput): Promise<PermissionGroup> {
    return this.uow.transaction(async (ctx) => {
      const existingGroup = await this.permissionGroupRepository.txFindById(ctx, input.groupId)
      if (!existingGroup) {
        throw new PermissionGroupNotFoundError(input.groupId)
      }

      if (input.data.name && input.data.name !== existingGroup.name) {
        const groupWithName = await this.permissionGroupRepository.txFindByName(
          ctx,
          input.data.name
        )
        if (groupWithName) {
          throw new PermissionGroupNameAlreadyExistsError(input.data.name)
        }
      }

      const updatedGroup = await this.permissionGroupRepository.txUpdate(
        ctx,
        input.groupId,
        input.data
      )
      if (!updatedGroup) {
        throw new PermissionGroupNotFoundError(input.groupId)
      }

      // Invalidate cache for all users in this group (their permissions may have changed)
      const userIdsInGroup = await this.userRepository.txGetUserIdsByGroupId(ctx, input.groupId)
      for (const userId of userIdsInGroup) {
        this.permissionCacheInvalidator.invalidateByUserId(userId)
      }

      return updatedGroup
    })
  }
}
