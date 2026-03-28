import { eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { PERMISSION_CACHE_TTL_MS } from '@/shared/domain/constants'
import { ForbiddenError, UnauthorizedError } from '@/shared/errors/domain-error'
import { db } from '@/shared/infra/database/connection'
import { permissionGroups, userPermissionGroups } from '@/shared/infra/database/schema/permissions'

/**
 * In-memory cache for user roles (permission groups).
 * Structure: Map<userId, { roles: string[], expiresAt: number }>
 */
interface RoleCacheEntry {
  roles: string[]
  expiresAt: number
}

const roleCache = new Map<string, RoleCacheEntry>()

/**
 * Fetches all permission group names (roles) for a user from the database.
 */
async function fetchUserRolesFromDb(userId: string): Promise<string[]> {
  const userRoles = await db
    .select({
      name: permissionGroups.name,
    })
    .from(userPermissionGroups)
    .innerJoin(permissionGroups, eq(userPermissionGroups.permissionGroupId, permissionGroups.id))
    .where(eq(userPermissionGroups.userId, userId))

  return userRoles.map((r) => r.name)
}

/**
 * Gets user roles with caching.
 * Cache TTL is defined by PERMISSION_CACHE_TTL_MS constant.
 */
async function getCachedUserRoles(userId: string): Promise<string[]> {
  const now = Date.now()
  const cached = roleCache.get(userId)

  if (cached && cached.expiresAt > now) {
    return cached.roles
  }

  // Cache miss or expired - fetch from database
  const roles = await fetchUserRolesFromDb(userId)

  roleCache.set(userId, {
    roles,
    expiresAt: now + PERMISSION_CACHE_TTL_MS,
  })

  return roles
}

/**
 * Invalidates the role cache for a specific user.
 * Call this when user permission groups are modified.
 */
export function invalidateRoleCache(userId: string): void {
  roleCache.delete(userId)
}

/**
 * Clears the entire role cache.
 * Useful for testing or when bulk role changes occur.
 */
export function clearRoleCache(): void {
  roleCache.clear()
}

/**
 * Check if a user has any of the required roles (permission groups).
 * Uses in-memory cache with 5-minute TTL to reduce database queries.
 *
 * @param userId - The user ID to check roles for
 * @param requiredRoles - Array of role names (user needs at least one)
 * @returns true if user has at least one role, false otherwise
 */
export async function checkUserRoles(userId: string, requiredRoles: string[]): Promise<boolean> {
  if (requiredRoles.length === 0) {
    return true
  }

  const userRoles = await getCachedUserRoles(userId)

  // Case-insensitive comparison for role names
  const normalizedUserRoles = userRoles.map((r) => r.toLowerCase())
  return requiredRoles.some((required) => normalizedUserRoles.includes(required.toLowerCase()))
}

/**
 * Check if a user has ALL of the required roles.
 *
 * @param userId - The user ID to check roles for
 * @param requiredRoles - Array of role names (user needs ALL of them)
 * @returns true if user has all roles, false otherwise
 */
export async function checkUserHasAllRoles(
  userId: string,
  requiredRoles: string[]
): Promise<boolean> {
  if (requiredRoles.length === 0) {
    return true
  }

  const userRoles = await getCachedUserRoles(userId)

  // Case-insensitive comparison for role names
  const normalizedUserRoles = userRoles.map((r) => r.toLowerCase())
  return requiredRoles.every((required) => normalizedUserRoles.includes(required.toLowerCase()))
}

/**
 * Get all roles for a user.
 *
 * @param userId - The user ID
 * @returns Array of role names
 */
export async function getUserRoles(userId: string): Promise<string[]> {
  return getCachedUserRoles(userId)
}

/**
 * Role guard plugin for RBAC-based access control.
 * Checks if user belongs to specific permission groups (roles).
 *
 * Usage:
 * ```typescript
 * // User needs at least one of the specified roles
 * .get('/admin', handler, { requireRole: ['Admin', 'SuperAdmin'] })
 *
 * // User needs all specified roles
 * .get('/super', handler, { requireAllRoles: ['Admin', 'Manager'] })
 * ```
 */
export const roleGuard = new Elysia({ name: 'role-guard' }).macro({
  /**
   * Requires user to have at least ONE of the specified roles.
   */
  requireRole: (requiredRoles: string[]) => ({
    // biome-ignore lint/suspicious/noExplicitAny: Elysia context typing is complex
    beforeHandle: async (context: any) => {
      const user = context.user as { id: string } | null | undefined

      if (!user) {
        throw new UnauthorizedError('Authentication required')
      }

      if (requiredRoles.length === 0) {
        return
      }

      const hasRole = await checkUserRoles(user.id, requiredRoles)

      if (!hasRole) {
        throw new ForbiddenError(`Insufficient role. Required: ${requiredRoles.join(' or ')}`)
      }
    },
  }),

  /**
   * Requires user to have ALL of the specified roles.
   */
  requireAllRoles: (requiredRoles: string[]) => ({
    // biome-ignore lint/suspicious/noExplicitAny: Elysia context typing is complex
    beforeHandle: async (context: any) => {
      const user = context.user as { id: string } | null | undefined

      if (!user) {
        throw new UnauthorizedError('Authentication required')
      }

      if (requiredRoles.length === 0) {
        return
      }

      const hasAllRoles = await checkUserHasAllRoles(user.id, requiredRoles)

      if (!hasAllRoles) {
        throw new ForbiddenError(`Insufficient roles. Required all: ${requiredRoles.join(', ')}`)
      }
    },
  }),
})
