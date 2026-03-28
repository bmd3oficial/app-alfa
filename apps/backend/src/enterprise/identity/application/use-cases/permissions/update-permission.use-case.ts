import {
  PermissionCodeAlreadyExistsError,
  PermissionNotFoundError,
} from '@/enterprise/identity/domain/errors/permission-group.errors'
import type { PermissionRepository } from '@/enterprise/identity/domain/permission.repository'
import type { Permission } from '@/enterprise/identity/domain/permission-group.entity'
import type { PermissionGroupRepository } from '@/enterprise/identity/domain/permission-group.repository'
import type { UserRepository } from '@/enterprise/identity/domain/user.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { PermissionCacheInvalidatorPort } from '../../ports/permission-cache-invalidator.port'

export interface UpdatePermissionInput {
  id: number
  data: {
    code?: string
    name?: string
    description?: string | null
    module?: string
  }
}

export class UpdatePermissionUseCase {
  constructor(
    private readonly permissionRepository: PermissionRepository,
    private readonly permissionGroupRepository: PermissionGroupRepository,
    private readonly userRepository: UserRepository,
    private readonly uow: UnitOfWork,
    private readonly permissionCacheInvalidator: PermissionCacheInvalidatorPort
  ) {}

  async execute(input: UpdatePermissionInput): Promise<Permission> {
    return this.uow.transaction(async (ctx) => {
      // Check if permission exists
      const existingPermission = await this.permissionRepository.findById(input.id)
      if (!existingPermission) {
        throw new PermissionNotFoundError(input.id)
      }

      // If code is being changed, check for uniqueness
      if (input.data.code && input.data.code !== existingPermission.code) {
        const permissionWithCode = await this.permissionRepository.txFindByCode(
          ctx,
          input.data.code
        )
        if (permissionWithCode) {
          throw new PermissionCodeAlreadyExistsError(input.data.code)
        }
      }

      const updated = await this.permissionRepository.txUpdate(ctx, input.id, input.data)
      if (!updated) {
        throw new PermissionNotFoundError(input.id)
      }

      // If permission code changed, invalidate cache for all affected users
      // Find all groups that have this permission, then all users in those groups
      const groupIds = await this.permissionGroupRepository.txGetGroupIdsByPermissionId(
        ctx,
        input.id
      )
      if (groupIds.length > 0) {
        const userIds = await this.userRepository.txGetUserIdsByGroupIds(ctx, groupIds)
        for (const userId of userIds) {
          this.permissionCacheInvalidator.invalidateByUserId(userId)
        }
      }

      return updated
    })
  }
}
