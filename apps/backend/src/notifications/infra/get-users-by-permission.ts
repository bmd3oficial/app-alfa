import { eq } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import {
  permissionGroupPermissions,
  permissions,
  userPermissionGroups,
} from '@/shared/infra/database/schema/permissions'

export function createGetUsersByPermission(db: Database) {
  return async (permissionCode: string): Promise<string[]> => {
    const result = await db
      .selectDistinct({ userId: userPermissionGroups.userId })
      .from(userPermissionGroups)
      .innerJoin(
        permissionGroupPermissions,
        eq(userPermissionGroups.permissionGroupId, permissionGroupPermissions.permissionGroupId)
      )
      .innerJoin(permissions, eq(permissionGroupPermissions.permissionId, permissions.id))
      .where(eq(permissions.code, permissionCode))

    return result.map((r) => r.userId)
  }
}
