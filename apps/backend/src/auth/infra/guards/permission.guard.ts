import { eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import {
  PERMISSION_CACHE_CLEANUP_INTERVAL_MS,
  PERMISSION_CACHE_MAX_ENTRIES,
  PERMISSION_CACHE_TTL_MS,
} from '@/shared/domain/constants'
import { ForbiddenError, UnauthorizedError } from '@/shared/errors/domain-error'
import { db } from '@/shared/infra/database/connection'
import {
  permissionGroupPermissions,
  permissions,
  userPermissionGroups,
} from '@/shared/infra/database/schema/permissions'

interface PermissionCacheEntry {
  permissions: string[]
  expiresAt: number
}

const permissionCache = new Map<string, PermissionCacheEntry>()

// Periodic cleanup of expired entries
const cleanupTimer = setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of permissionCache) {
    if (entry.expiresAt <= now) {
      permissionCache.delete(key)
    }
  }
}, PERMISSION_CACHE_CLEANUP_INTERVAL_MS)
cleanupTimer.unref()

async function fetchUserPermissionsFromDb(userId: string): Promise<string[]> {
  const userPermissions = await db
    .select({
      code: permissions.code,
    })
    .from(userPermissionGroups)
    .innerJoin(
      permissionGroupPermissions,
      eq(userPermissionGroups.permissionGroupId, permissionGroupPermissions.permissionGroupId)
    )
    .innerJoin(permissions, eq(permissionGroupPermissions.permissionId, permissions.id))
    .where(eq(userPermissionGroups.userId, userId))

  return userPermissions.map((p) => p.code)
}

async function getCachedUserPermissions(userId: string): Promise<string[]> {
  const now = Date.now()
  const cached = permissionCache.get(userId)

  if (cached && cached.expiresAt > now) {
    return cached.permissions
  }

  const perms = await fetchUserPermissionsFromDb(userId)

  // FIFO eviction if at max capacity
  if (permissionCache.size >= PERMISSION_CACHE_MAX_ENTRIES && !permissionCache.has(userId)) {
    const firstKey = permissionCache.keys().next().value
    if (firstKey) permissionCache.delete(firstKey)
  }

  permissionCache.set(userId, {
    permissions: perms,
    expiresAt: now + PERMISSION_CACHE_TTL_MS,
  })

  return perms
}

export function invalidatePermissionCache(userId: string): void {
  permissionCache.delete(userId)
}

export function clearPermissionCache(): void {
  permissionCache.clear()
}

export function getPermissionCacheSize(): number {
  return permissionCache.size
}

export async function checkUserPermissions(
  userId: string,
  requiredPermissions: string[]
): Promise<boolean> {
  if (requiredPermissions.length === 0) {
    return true
  }

  const userPermissions = await getCachedUserPermissions(userId)
  return requiredPermissions.some((required) => userPermissions.includes(required))
}

export const permissionGuard = new Elysia({ name: 'permission-guard' }).macro({
  requirePermission: (requiredPermissions: string[]) => ({
    // biome-ignore lint/suspicious/noExplicitAny: Elysia context typing is complex
    beforeHandle: async (context: any) => {
      const user = context.user as { id: string } | null | undefined

      if (!user) {
        throw new UnauthorizedError('Authentication required')
      }

      if (requiredPermissions.length === 0) {
        return
      }

      const hasPermission = await checkUserPermissions(user.id, requiredPermissions)

      if (!hasPermission) {
        throw new ForbiddenError(
          `Insufficient permissions. Required: ${requiredPermissions.join(' or ')}`
        )
      }
    },
  }),
})
