import { PermissionGroupNameAlreadyExistsError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import type { PermissionGroup } from '@/enterprise/identity/domain/permission-group.entity'
import type { PermissionGroupRepository } from '@/enterprise/identity/domain/permission-group.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'

export interface CreatePermissionGroupInput {
  name: string
  description?: string | null
  active?: boolean
}

export class CreatePermissionGroupUseCase {
  constructor(
    private readonly permissionGroupRepository: PermissionGroupRepository,
    private readonly uow: UnitOfWork
  ) {}

  async execute(input: CreatePermissionGroupInput): Promise<PermissionGroup> {
    return this.uow.transaction(async (ctx) => {
      const existingGroup = await this.permissionGroupRepository.txFindByName(ctx, input.name)
      if (existingGroup) {
        throw new PermissionGroupNameAlreadyExistsError(input.name)
      }

      return this.permissionGroupRepository.txCreate(ctx, {
        name: input.name,
        description: input.description,
        active: input.active ?? true,
      })
    })
  }
}
