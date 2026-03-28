import type { PermissionGroup } from '@/enterprise/identity/domain/permission-group.entity'
import type { PermissionGroupRepository } from '@/enterprise/identity/domain/permission-group.repository'

export interface ListPermissionGroupsInput {
  limit?: number
  offset?: number
  activeOnly?: boolean
}

export class ListPermissionGroupsUseCase {
  constructor(private readonly permissionGroupRepository: PermissionGroupRepository) {}

  async execute(input: ListPermissionGroupsInput): Promise<PermissionGroup[]> {
    return this.permissionGroupRepository.findAll({
      limit: input.limit,
      offset: input.offset,
      activeOnly: input.activeOnly,
    })
  }
}
