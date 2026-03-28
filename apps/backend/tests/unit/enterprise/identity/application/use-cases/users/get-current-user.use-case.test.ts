import { describe, expect, it, mock } from 'bun:test'
import { GetCurrentUserUseCase } from '@/enterprise/identity/application/use-cases/users/get-current-user.use-case'
import { UserNotFoundError } from '@/enterprise/identity/domain/errors/user.errors'
import type {
  User,
  UserRepository,
  UserWithPermissions,
} from '@/enterprise/identity/domain/user.repository'

/**
 * Creates a default mock User object for type safety.
 * Only used when methods that return User are called (which shouldn't happen in this test).
 */
function createDefaultMockUser(): User {
  return {
    id: 'mock-user-id',
    name: 'Mock User',
    email: 'mock@example.com',
    emailVerified: false,
    image: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

function createMockUserRepository(options: {
  userWithPermissions?: UserWithPermissions | null
}): UserRepository {
  const defaultUser = createDefaultMockUser()

  return {
    findById: mock(() => Promise.resolve(null)),
    findByEmail: mock(() => Promise.resolve(null)),
    findAll: mock(() => Promise.resolve([])),
    create: mock(() => Promise.resolve(defaultUser)),
    update: mock(() => Promise.resolve(null)),
    delete: mock(() => Promise.resolve(false)),
    findByIds: mock(() => Promise.resolve([])),
    deleteByIds: mock(() => Promise.resolve(0)),
    getUserGroups: mock(() => Promise.resolve([])),
    setUserGroups: mock(() => Promise.resolve()),
    addUserToGroup: mock(() => Promise.resolve()),
    removeUserFromGroup: mock(() => Promise.resolve(false)),
    txFindById: mock(() => Promise.resolve(null)),
    txFindByEmail: mock(() => Promise.resolve(null)),
    txCreate: mock(() => Promise.resolve(defaultUser)),
    txUpdate: mock(() => Promise.resolve(null)),
    txDelete: mock(() => Promise.resolve(false)),
    txFindByIds: mock(() => Promise.resolve([])),
    txDeleteByIds: mock(() => Promise.resolve(0)),
    findByIdWithPermissions: mock(() => Promise.resolve(options.userWithPermissions ?? null)),
  }
}

describe('GetCurrentUserUseCase', () => {
  describe('execute', () => {
    it('should return user data with empty permissions when user has no groups', async () => {
      const mockRepository = createMockUserRepository({
        userWithPermissions: {
          id: 'user-1',
          name: 'Test User',
          email: 'test@example.com',
          emailVerified: true,
          image: null,
          contato: null,
          status: 'active',
          role: 'user',
          createdAt: new Date('2024-01-01'),
          updatedAt: null,
          permissionGroups: [],
          permissions: [],
        },
      })

      const useCase = new GetCurrentUserUseCase(mockRepository)

      const result = await useCase.execute({ userId: 'user-1' })

      expect(result.id).toBe('user-1')
      expect(result.name).toBe('Test User')
      expect(result.email).toBe('test@example.com')
      expect(result.permissionGroups).toEqual([])
      expect(result.permissions).toEqual([])
    })

    it('should throw UserNotFoundError when user does not exist', async () => {
      const mockRepository = createMockUserRepository({
        userWithPermissions: null,
      })

      const useCase = new GetCurrentUserUseCase(mockRepository)

      await expect(useCase.execute({ userId: 'non-existent' })).rejects.toThrow(UserNotFoundError)
    })

    it('should return user with permissions from multiple groups', async () => {
      const mockRepository = createMockUserRepository({
        userWithPermissions: {
          id: 'user-1',
          name: 'Admin User',
          email: 'admin@example.com',
          emailVerified: true,
          image: null,
          contato: null,
          status: 'active',
          role: 'admin',
          createdAt: new Date('2024-01-01'),
          updatedAt: null,
          permissionGroups: [
            {
              id: 1,
              name: 'Administrators',
              permissions: [
                { code: 'view_users', name: 'View Users', module: 'users' },
                { code: 'edit_users', name: 'Edit Users', module: 'users' },
              ],
            },
            {
              id: 2,
              name: 'Viewers',
              permissions: [{ code: 'view_logs', name: 'View Logs', module: 'logs' }],
            },
          ],
          permissions: ['view_users', 'edit_users', 'view_logs'],
        },
      })

      const useCase = new GetCurrentUserUseCase(mockRepository)

      const result = await useCase.execute({ userId: 'user-1' })

      expect(result.permissionGroups).toHaveLength(2)
      expect(result.permissions).toContain('view_users')
      expect(result.permissions).toContain('edit_users')
      expect(result.permissions).toContain('view_logs')
    })

    it('should handle groups with no permissions', async () => {
      const mockRepository = createMockUserRepository({
        userWithPermissions: {
          id: 'user-1',
          name: 'Limited User',
          email: 'limited@example.com',
          emailVerified: false,
          image: null,
          contato: null,
          status: 'active',
          role: 'user',
          createdAt: new Date('2024-01-01'),
          updatedAt: null,
          permissionGroups: [
            {
              id: 1,
              name: 'Empty Group',
              permissions: [],
            },
          ],
          permissions: [],
        },
      })

      const useCase = new GetCurrentUserUseCase(mockRepository)

      const result = await useCase.execute({ userId: 'user-1' })

      expect(result.permissionGroups).toHaveLength(1)
      expect(result.permissionGroups[0].name).toBe('Empty Group')
      expect(result.permissionGroups[0].permissions).toEqual([])
      expect(result.permissions).toEqual([])
    })

    it('should return deduplicated permissions', async () => {
      const mockRepository = createMockUserRepository({
        userWithPermissions: {
          id: 'user-1',
          name: 'Multi-group User',
          email: 'multi@example.com',
          emailVerified: true,
          image: null,
          contato: null,
          status: 'active',
          role: 'user',
          createdAt: new Date('2024-01-01'),
          updatedAt: null,
          permissionGroups: [
            {
              id: 1,
              name: 'Group A',
              permissions: [{ code: 'view_users', name: 'View Users', module: 'users' }],
            },
            {
              id: 2,
              name: 'Group B',
              permissions: [{ code: 'view_users', name: 'View Users', module: 'users' }],
            },
          ],
          permissions: ['view_users'],
        },
      })

      const useCase = new GetCurrentUserUseCase(mockRepository)

      const result = await useCase.execute({ userId: 'user-1' })

      const viewUsersCount = result.permissions.filter((p) => p === 'view_users').length
      expect(viewUsersCount).toBe(1)
    })
  })
})
