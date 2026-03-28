import type {
  ExtendedUser,
  PermissionGroupWithPermissions,
  PermissionInfo,
  UserWithPermissions,
} from '../../domain/user.repository'

/**
 * Raw row data from the database query joining users, groups, and permissions.
 */
export interface UserGroupPermissionRow {
  groupId: number
  groupName: string
  permissionCode: string | null
  permissionName: string | null
  permissionModule: string | null
}

/**
 * Mapper responsible for transforming raw database rows into
 * UserWithPermissions domain objects.
 *
 * Extracted from DrizzleUserRepository to follow Single Responsibility Principle.
 */
export class UserPermissionsMapper {
  /**
   * Maps raw user data and group/permission rows into a UserWithPermissions object.
   *
   * @param userData - The extended user data
   * @param rows - The raw rows from the joined query
   * @returns The complete UserWithPermissions object
   */
  mapToUserWithPermissions(
    userData: ExtendedUser,
    rows: UserGroupPermissionRow[]
  ): UserWithPermissions {
    const groupsMap = this.buildGroupsMap(rows)
    const permissions = this.extractUniquePermissionCodes(rows)

    return {
      ...userData,
      permissionGroups: Array.from(groupsMap.values()),
      permissions,
    }
  }

  /**
   * Builds a map of permission groups with their permissions from raw rows.
   */
  private buildGroupsMap(
    rows: UserGroupPermissionRow[]
  ): Map<number, PermissionGroupWithPermissions> {
    const groupsMap = new Map<number, PermissionGroupWithPermissions>()

    for (const row of rows) {
      if (!groupsMap.has(row.groupId)) {
        groupsMap.set(row.groupId, {
          id: row.groupId,
          name: row.groupName,
          permissions: [],
        })
      }

      if (row.permissionCode) {
        const permission = this.buildPermissionInfo(row)
        groupsMap.get(row.groupId)?.permissions.push(permission)
      }
    }

    return groupsMap
  }

  /**
   * Builds a PermissionInfo object from a row.
   */
  private buildPermissionInfo(row: UserGroupPermissionRow): PermissionInfo {
    return {
      code: row.permissionCode ?? '',
      name: row.permissionName ?? '',
      module: row.permissionModule ?? '',
    }
  }

  /**
   * Extracts unique permission codes from the rows.
   */
  private extractUniquePermissionCodes(rows: UserGroupPermissionRow[]): string[] {
    const codes = rows
      .map((row) => row.permissionCode)
      .filter((code): code is string => code !== null)

    return [...new Set(codes)]
  }
}
