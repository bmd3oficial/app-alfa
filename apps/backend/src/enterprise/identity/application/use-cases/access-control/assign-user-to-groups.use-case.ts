import { PermissionGroupsNotFoundError } from '@/enterprise/identity/domain/errors/permission-group.errors'
import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import type { PermissionGroup } from '@/enterprise/identity/domain/permission-group.entity'
import type { PermissionGroupRepository } from '@/enterprise/identity/domain/permission-group.repository'
import type { UserRepository } from '@/enterprise/identity/domain/user.repository'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { PermissionCacheInvalidatorPort } from '../../ports/permission-cache-invalidator.port'

export interface AssignUserToGroupsInput {
  userId: string
  groupIds: number[]
}

export interface AssignUserToGroupsOutput {
  userId: string
  groups: PermissionGroup[]
}

export class AssignUserToGroupsUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly permissionGroupRepository: PermissionGroupRepository,
    private readonly uow: UnitOfWork,
    private readonly permissionCacheInvalidator: PermissionCacheInvalidatorPort
  ) {}

  async execute(input: AssignUserToGroupsInput): Promise<AssignUserToGroupsOutput> {
    return this.uow.transaction(async (ctx) => {
      const user = await this.userRepository.txFindById(ctx, input.userId)
      if (!user) {
        throw new UserNotFoundError(input.userId)
      }

      // Batch validation: fetch all groups in a single query (fixes N+1)
      if (input.groupIds.length > 0) {
        const foundGroups = await this.permissionGroupRepository.txFindByIds(ctx, input.groupIds)
        const foundIds = new Set(foundGroups.map((g) => g.id))
        const missingIds = input.groupIds.filter((id) => !foundIds.has(id))

        if (missingIds.length > 0) {
          throw new PermissionGroupsNotFoundError(missingIds)
        }
      }

      // Use transactional method to ensure atomicity
      await this.userRepository.txSetUserGroups(ctx, input.userId, input.groupIds)

      // Use transactional method to read within the same transaction
      const groups = await this.userRepository.txGetUserGroups(ctx, input.userId)

      // Invalidate permission cache for the user (their permissions have changed)
      this.permissionCacheInvalidator.invalidateByUserId(input.userId)

      return {
        userId: input.userId,
        groups,
      }
    })
  }
}
