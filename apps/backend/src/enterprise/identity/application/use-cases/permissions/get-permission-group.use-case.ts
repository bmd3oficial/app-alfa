import { PermissionGroupNotFoundError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import type { PermissionGroupWithPermissions } from '@/enterprise/identity/domain/permission-group.entity'
import type { PermissionGroupRepository } from '@/enterprise/identity/domain/permission-group.repository'

export interface GetPermissionGroupInput {
  groupId: number
}

export class GetPermissionGroupUseCase {
  constructor(private readonly permissionGroupRepository: PermissionGroupRepository) {}

  async execute(input: GetPermissionGroupInput): Promise<PermissionGroupWithPermissions> {
    const group = await this.permissionGroupRepository.findByIdWithPermissions(input.groupId)

    if (!group) {
      throw new PermissionGroupNotFoundError(input.groupId)
    }

    return group
  }
}
