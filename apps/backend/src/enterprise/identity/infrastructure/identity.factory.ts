import type { EventBus } from '@/shared/domain/events/event-bus'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
// Access Control Use Cases
import { AssignUserToGroupsUseCase } from '../application/use-cases/access-control/assign-user-to-groups.use-case'
import { ListUserGroupsUseCase } from '../application/use-cases/access-control/list-user-groups.use-case'
import { RemoveUserFromGroupUseCase } from '../application/use-cases/access-control/remove-user-from-group.use-case'
import { CreatePermissionUseCase } from '../application/use-cases/permissions/create-permission.use-case'
import { CreatePermissionGroupUseCase } from '../application/use-cases/permissions/create-permission-group.use-case'
import { DeletePermissionUseCase } from '../application/use-cases/permissions/delete-permission.use-case'
import { DeletePermissionGroupUseCase } from '../application/use-cases/permissions/delete-permission-group.use-case'
import { GetPermissionGroupUseCase } from '../application/use-cases/permissions/get-permission-group.use-case'
// Permission Group Use Cases
import { ListPermissionGroupsUseCase } from '../application/use-cases/permissions/list-permission-groups.use-case'
// Permission Use Cases
import { ListPermissionsUseCase } from '../application/use-cases/permissions/list-permissions.use-case'
import { SetGroupPermissionsUseCase } from '../application/use-cases/permissions/set-group-permissions.use-case'
import { UpdatePermissionUseCase } from '../application/use-cases/permissions/update-permission.use-case'
import { UpdatePermissionGroupUseCase } from '../application/use-cases/permissions/update-permission-group.use-case'
// User Use Cases
import { CreateUserUseCase } from '../application/use-cases/users/create-user.use-case'
import { DeleteUserUseCase } from '../application/use-cases/users/delete-user.use-case'
import { GetCurrentUserUseCase } from '../application/use-cases/users/get-current-user.use-case'
import { GetUserUseCase } from '../application/use-cases/users/get-user.use-case'
import { ListUsersUseCase } from '../application/use-cases/users/list-users.use-case'
import { UpdateUserUseCase } from '../application/use-cases/users/update-user.use-case'
import { PermissionCacheInvalidatorAdapter } from './adapters/permission-cache-invalidator.adapter'
import { DrizzlePermissionRepository } from './repositories/drizzle-permission.repository'
import { DrizzlePermissionGroupRepository } from './repositories/drizzle-permission-group.repository'
// Repositories
import { DrizzleUserRepository } from './repositories/drizzle-user.repository'

export interface IdentityDependencies {
  repositories: {
    user: DrizzleUserRepository
    permissionGroup: DrizzlePermissionGroupRepository
    permission: DrizzlePermissionRepository
  }
  useCases: {
    // Users
    createUser: CreateUserUseCase
    deleteUser: DeleteUserUseCase
    getUser: GetUserUseCase
    getCurrentUser: GetCurrentUserUseCase
    listUsers: ListUsersUseCase
    updateUser: UpdateUserUseCase
    // Permission Groups
    listPermissionGroups: ListPermissionGroupsUseCase
    getPermissionGroup: GetPermissionGroupUseCase
    createPermissionGroup: CreatePermissionGroupUseCase
    updatePermissionGroup: UpdatePermissionGroupUseCase
    deletePermissionGroup: DeletePermissionGroupUseCase
    setGroupPermissions: SetGroupPermissionsUseCase
    // Permissions
    listPermissions: ListPermissionsUseCase
    createPermission: CreatePermissionUseCase
    updatePermission: UpdatePermissionUseCase
    deletePermission: DeletePermissionUseCase
    // Access Control
    assignUserToGroups: AssignUserToGroupsUseCase
    removeUserFromGroup: RemoveUserFromGroupUseCase
    listUserGroups: ListUserGroupsUseCase
  }
}

export function createIdentityDependencies(db: Database, eventBus: EventBus): IdentityDependencies {
  const userRepository = new DrizzleUserRepository(db)
  const permissionGroupRepository = new DrizzlePermissionGroupRepository(db)
  const permissionRepository = new DrizzlePermissionRepository(db)
  const uow = new DrizzleUnitOfWork(db)
  const permissionCacheInvalidator = new PermissionCacheInvalidatorAdapter()

  return {
    repositories: {
      user: userRepository,
      permissionGroup: permissionGroupRepository,
      permission: permissionRepository,
    },
    useCases: {
      // Users
      createUser: new CreateUserUseCase(userRepository, uow, eventBus),
      deleteUser: new DeleteUserUseCase(userRepository, uow, eventBus),
      getUser: new GetUserUseCase(userRepository),
      getCurrentUser: new GetCurrentUserUseCase(userRepository),
      listUsers: new ListUsersUseCase(userRepository),
      updateUser: new UpdateUserUseCase(userRepository, uow, eventBus),
      // Permission Groups
      listPermissionGroups: new ListPermissionGroupsUseCase(permissionGroupRepository),
      getPermissionGroup: new GetPermissionGroupUseCase(permissionGroupRepository),
      createPermissionGroup: new CreatePermissionGroupUseCase(permissionGroupRepository, uow),
      updatePermissionGroup: new UpdatePermissionGroupUseCase(
        permissionGroupRepository,
        userRepository,
        uow,
        permissionCacheInvalidator
      ),
      deletePermissionGroup: new DeletePermissionGroupUseCase(
        permissionGroupRepository,
        userRepository,
        uow,
        permissionCacheInvalidator
      ),
      setGroupPermissions: new SetGroupPermissionsUseCase(
        permissionGroupRepository,
        permissionRepository,
        userRepository,
        uow,
        permissionCacheInvalidator
      ),
      // Permissions
      listPermissions: new ListPermissionsUseCase(permissionRepository),
      createPermission: new CreatePermissionUseCase(permissionRepository, uow),
      updatePermission: new UpdatePermissionUseCase(
        permissionRepository,
        permissionGroupRepository,
        userRepository,
        uow,
        permissionCacheInvalidator
      ),
      deletePermission: new DeletePermissionUseCase(
        permissionRepository,
        permissionGroupRepository,
        uow
      ),
      // Access Control
      assignUserToGroups: new AssignUserToGroupsUseCase(
        userRepository,
        permissionGroupRepository,
        uow,
        permissionCacheInvalidator
      ),
      removeUserFromGroup: new RemoveUserFromGroupUseCase(
        userRepository,
        uow,
        permissionCacheInvalidator
      ),
      listUserGroups: new ListUserGroupsUseCase(userRepository),
    },
  }
}
