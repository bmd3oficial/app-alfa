import { PermissionCodeAlreadyExistsError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import type { PermissionRepository } from '@/enterprise/identity/domain/permission.repository'
import type { Permission } from '@/enterprise/identity/domain/permission-group.entity'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface CreatePermissionInput {
  code: string
  name: string
  description?: string | null
  module: string
}

export class CreatePermissionUseCase {
  constructor(
    private readonly permissionRepository: PermissionRepository,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: CreatePermissionInput): Promise<Permission> {
    return this.uow.transaction(async (ctx) => {
      // Check if permission code already exists
      const existingPermission = await this.permissionRepository.txFindByCode(ctx, input.code)
      if (existingPermission) {
        throw new PermissionCodeAlreadyExistsError(input.code)
      }

      return this.permissionRepository.txCreate(ctx, {
        code: input.code,
        name: input.name,
        description: input.description,
        module: input.module,
      })
    })
  }
}
