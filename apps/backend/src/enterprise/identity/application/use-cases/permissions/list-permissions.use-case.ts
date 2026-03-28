import type { PermissionRepository } from '@/enterprise/identity/domain/permission.repository'
import type { Permission } from '@/enterprise/identity/domain/permission-group.entity'

export interface ListPermissionsInput {
  module?: string
}

export class ListPermissionsUseCase {
  constructor(private readonly permissionRepository: PermissionRepository) {}

  async execute(input: ListPermissionsInput): Promise<Permission[]> {
    return this.permissionRepository.findAll({
      module: input.module,
    })
  }
}
