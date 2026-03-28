import {
  PermissionInUseError,
  PermissionNotFoundError,
} from '@/enterprise/identity/domain/errors/permission-group.errors'
import type { PermissionRepository } from '@/enterprise/identity/domain/permission.repository'
import type { PermissionGroupRepository } from '@/enterprise/identity/domain/permission-group.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface DeletePermissionInput {
  id: number
}

export interface DeletePermissionOutput {
  deleted: boolean
  id: number
}

export class DeletePermissionUseCase {
  constructor(
    private readonly permissionRepository: PermissionRepository,
    private readonly permissionGroupRepository: PermissionGroupRepository,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: DeletePermissionInput): Promise<DeletePermissionOutput> {
    return this.uow.transaction(async (ctx) => {
      // Check if permission exists
      const existingPermission = await this.permissionRepository.txFindById(ctx, input.id)
      if (!existingPermission) {
        throw new PermissionNotFoundError(input.id)
      }

      // Check if permission is assigned to any groups (single query - no N+1)
      const groupIds = await this.permissionGroupRepository.txGetGroupIdsByPermissionId(
        ctx,
        input.id
      )
      if (groupIds.length > 0) {
        throw new PermissionInUseError(input.id)
      }

      const deleted = await this.permissionRepository.txDelete(ctx, input.id)

      // Note: No cache invalidation needed here because if permission is in use,
      // we throw an error above. If it's not in use, no users have this permission.

      return {
        deleted,
        id: input.id,
      }
    })
  }
}
