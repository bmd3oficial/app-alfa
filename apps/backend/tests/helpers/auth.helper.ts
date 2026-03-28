/**
 * Authentication Helper for Tests
 *
 * Provides utilities for creating test users and obtaining auth tokens.
 * Used in both integration and E2E tests.
 */

import { eq } from 'drizzle-orm'
import type { Elysia } from 'elysia'
import {
  authAccounts,
  permissionGroupPermissions,
  permissionGroups,
  permissions,
  sessions,
  userPermissionGroups,
  users,
} from '@/shared/infra/database/schema'
import { getJsonResponse, type SuccessResponse, testPost } from './test-app'
import { getTestDb, type TestDatabase } from './test-db'

/**
 * Test user data shape.
 */
export interface TestUser {
  id: string
  email: string
  name: string
  password: string
}

/**
 * Test user with token for authenticated requests.
 */
export interface AuthenticatedTestUser extends TestUser {
  token: string
  sessionId: string
}

/**
 * Permission data for test setup.
 */
export interface TestPermission {
  code: string
  name: string
  module: string
}

/**
 * Permission group data for test setup.
 */
export interface TestPermissionGroup {
  name: string
  description?: string
  permissions: string[] // Permission codes
}

// Counter for generating unique test data
let testUserCounter = 0

/**
 * Generate unique test user data.
 */
export function generateTestUserData(overrides?: Partial<TestUser>): Omit<TestUser, 'id'> {
  testUserCounter++
  const uniqueSuffix = `${testUserCounter}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return {
    email: overrides?.email ?? `test-user-${uniqueSuffix}@example.com`,
    name: overrides?.name ?? `Test User ${testUserCounter}`,
    password: overrides?.password ?? 'TestPassword123!',
  }
}

/**
 * Reset the test user counter.
 * Call this in beforeEach() for test isolation.
 */
export function resetTestUserCounter(): void {
  testUserCounter = 0
}

/**
 * Create a test user directly in the database.
 * This bypasses the registration flow for faster test setup.
 *
 * @param db - The test database instance
 * @param data - User data (optional, generates random data if not provided)
 * @returns The created user with password
 */
export async function createTestUserInDb(
  db: TestDatabase,
  data?: Partial<TestUser>
): Promise<TestUser> {
  const userData = generateTestUserData(data)
  const userId = crypto.randomUUID()

  // Hash the password using Bun's built-in password hashing
  const hashedPassword = await Bun.password.hash(userData.password, {
    algorithm: 'bcrypt',
    cost: 4, // Lower cost for faster tests
  })

  // Insert user
  await db.insert(users).values({
    id: userId,
    email: userData.email,
    name: userData.name,
    emailVerified: true,
    status: 'Ativo',
  })

  // Insert auth account with password
  await db.insert(authAccounts).values({
    id: crypto.randomUUID(),
    accountId: userId,
    providerId: 'credential',
    userId: userId,
    password: hashedPassword,
  })

  return {
    id: userId,
    ...userData,
  }
}

/**
 * Create a session for a test user directly in the database.
 * This bypasses the login flow for faster test setup.
 *
 * @param db - The test database instance
 * @param userId - The user ID to create session for
 * @returns Session token and ID
 */
export async function createTestSessionInDb(
  db: TestDatabase,
  userId: string
): Promise<{ token: string; sessionId: string }> {
  const sessionId = crypto.randomUUID()
  const token = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

  await db.insert(sessions).values({
    id: sessionId,
    token: token,
    userId: userId,
    expiresAt: expiresAt,
    ipAddress: '127.0.0.1',
    userAgent: 'test-agent',
  })

  return { token, sessionId }
}

/**
 * Create a test user with a valid session.
 * Combines createTestUserInDb and createTestSessionInDb.
 *
 * @param db - The test database instance
 * @param data - User data (optional)
 * @returns User with authentication token
 */
export async function createAuthenticatedTestUser(
  db: TestDatabase,
  data?: Partial<TestUser>
): Promise<AuthenticatedTestUser> {
  const user = await createTestUserInDb(db, data)
  const { token, sessionId } = await createTestSessionInDb(db, user.id)

  return {
    ...user,
    token,
    sessionId,
  }
}

/**
 * Create permissions in the database.
 * If a permission with the same code already exists, reuse it (idempotent).
 *
 * @param db - The test database instance
 * @param permissionList - List of permissions to create
 * @returns Map of permission code to permission ID
 */
export async function createPermissionsInDb(
  db: TestDatabase,
  permissionList: TestPermission[]
): Promise<Map<string, number>> {
  const permissionMap = new Map<string, number>()

  for (const perm of permissionList) {
    // First, check if permission already exists
    const existing = await db
      .select({ id: permissions.id })
      .from(permissions)
      .where(eq(permissions.code, perm.code))
      .limit(1)

    if (existing[0]) {
      // Reuse existing permission
      permissionMap.set(perm.code, existing[0].id)
    } else {
      // Create new permission
      try {
        const result = await db
          .insert(permissions)
          .values({
            code: perm.code,
            name: perm.name,
            module: perm.module,
          })
          .returning({ id: permissions.id })

        if (result[0]) {
          permissionMap.set(perm.code, result[0].id)
        }
      } catch (error) {
        // Handle race condition where permission was created between check and insert
        const fallback = await db
          .select({ id: permissions.id })
          .from(permissions)
          .where(eq(permissions.code, perm.code))
          .limit(1)

        if (fallback[0]) {
          permissionMap.set(perm.code, fallback[0].id)
        } else {
          throw error
        }
      }
    }
  }

  return permissionMap
}

/**
 * Create a permission group with permissions.
 *
 * @param db - The test database instance
 * @param group - Permission group data
 * @param permissionMap - Map of permission codes to IDs
 * @returns The created permission group ID
 */
export async function createPermissionGroupInDb(
  db: TestDatabase,
  group: TestPermissionGroup,
  permissionMap: Map<string, number>
): Promise<number> {
  const result = await db
    .insert(permissionGroups)
    .values({
      name: group.name,
      description: group.description,
      active: true,
    })
    .returning({ id: permissionGroups.id })

  const groupId = result[0]?.id
  if (!groupId) {
    throw new Error('Failed to create permission group')
  }

  // Link permissions to group
  for (const permCode of group.permissions) {
    const permId = permissionMap.get(permCode)
    if (permId) {
      await db.insert(permissionGroupPermissions).values({
        permissionGroupId: groupId,
        permissionId: permId,
      })
    }
  }

  return groupId
}

/**
 * Assign a permission group to a user.
 *
 * @param db - The test database instance
 * @param userId - The user ID
 * @param groupId - The permission group ID
 */
export async function assignPermissionGroupToUser(
  db: TestDatabase,
  userId: string,
  groupId: number
): Promise<void> {
  await db.insert(userPermissionGroups).values({
    userId: userId,
    permissionGroupId: groupId,
  })
}

/**
 * Create a test user with specific permissions.
 * Sets up the full permission hierarchy: permissions → group → user.
 *
 * @param db - The test database instance
 * @param permissionCodes - List of permission codes the user should have
 * @param userData - Optional user data overrides
 * @returns Authenticated user with the specified permissions
 */
export async function createTestUserWithPermissions(
  db: TestDatabase,
  permissionCodes: string[],
  userData?: Partial<TestUser>
): Promise<AuthenticatedTestUser> {
  // Create the user
  const user = await createAuthenticatedTestUser(db, userData)

  // Create permissions
  const permissionList: TestPermission[] = permissionCodes.map((code) => ({
    code,
    name: code.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
    module: code.split('_')[1] ?? 'general',
  }))

  const permissionMap = await createPermissionsInDb(db, permissionList)

  // Create a permission group with all permissions
  const groupId = await createPermissionGroupInDb(
    db,
    {
      name: `Test Group for ${user.id}`,
      description: 'Auto-created for testing',
      permissions: permissionCodes,
    },
    permissionMap
  )

  // Assign group to user
  await assignPermissionGroupToUser(db, user.id, groupId)

  return user
}

/**
 * Login a test user via the API and get the token.
 * Use this for E2E tests that need to test the actual login flow.
 *
 * @param app - The Elysia app instance
 * @param email - User email
 * @param password - User password
 * @returns The auth token
 */
export async function loginTestUser(
  app: Elysia,
  email: string,
  password: string
): Promise<{ token: string; user: { id: string; email: string; name: string } }> {
  const response = await testPost(app, '/api/v1/auth/login', { email, password })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Login failed: ${error}`)
  }

  const data =
    await getJsonResponse<
      SuccessResponse<{
        token: string
        user: { id: string; email: string; name: string }
      }>
    >(response)

  if (!data.success) {
    throw new Error('Login response indicates failure')
  }

  return data.data
}

/**
 * Register a new test user via the API.
 * Use this for E2E tests that need to test the actual registration flow.
 *
 * @param app - The Elysia app instance
 * @param userData - User registration data
 * @returns The created user
 */
export async function registerTestUser(
  app: Elysia,
  userData: { email: string; password: string; name: string }
): Promise<{ user: { id: string; email: string; name: string } }> {
  const response = await testPost(app, '/api/v1/auth/register', userData)

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Registration failed: ${error}`)
  }

  const data =
    await getJsonResponse<
      SuccessResponse<{
        user: { id: string; email: string; name: string }
      }>
    >(response)

  if (!data.success) {
    throw new Error('Registration response indicates failure')
  }

  return data.data
}

/**
 * Get authorization headers for a test user.
 *
 * @param token - The session token
 * @returns Headers object with Authorization header
 */
export function getAuthHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
  }
}

/**
 * Standard test permissions commonly used in tests.
 */
export const TEST_PERMISSIONS = {
  USERS: {
    VIEW: 'view_users',
    CREATE: 'create_users',
    UPDATE: 'update_users',
    DELETE: 'delete_users',
  },
  LOGS: {
    VIEW: 'view_logs',
  },
  SUPPLIERS: {
    VIEW: 'view_suppliers',
    CREATE: 'create_suppliers',
    UPDATE: 'update_suppliers',
    DELETE: 'delete_suppliers',
  },
  CLIENTS: {
    VIEW: 'view_clients',
    CREATE: 'create_clients',
    UPDATE: 'update_clients',
    DELETE: 'delete_clients',
  },
  CONTRACTS: {
    VIEW: 'view_contracts',
    CREATE: 'create_contracts',
    UPDATE: 'update_contracts',
    DELETE: 'delete_contracts',
  },
  OPERATIONS: {
    VIEW: 'view_operations',
    CREATE: 'create_operations',
  },
  FINANCE: {
    VIEW: 'view_finance',
    CREATE: 'create_finance',
    UPDATE: 'update_finance',
    DELETE: 'delete_finance',
  },
  INCIDENTS: {
    VIEW: 'view_incidents',
    CREATE: 'create_incidents',
    UPDATE: 'update_incidents',
    DELETE: 'delete_incidents',
  },
} as const
