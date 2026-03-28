import type {
  Permission,
  PermissionGroup,
  PermissionGroupWithPermissions,
} from '@/enterprise/identity/domain/permission-group.entity'

let groupCounter = 0

export function createPermissionGroup(overrides: Partial<PermissionGroup> = {}): PermissionGroup {
  groupCounter++
  const now = new Date()
  return {
    id: overrides.id ?? groupCounter,
    name: overrides.name ?? `Group ${groupCounter}`,
    description: overrides.description ?? null,
    active: overrides.active ?? true,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  }
}

export function createPermissionGroupWithPermissions(
  overrides: Partial<PermissionGroupWithPermissions> & { permissions?: Permission[] } = {}
): PermissionGroupWithPermissions {
  const group = createPermissionGroup(overrides)
  return {
    ...group,
    permissions: overrides.permissions ?? [],
  }
}

export function createPermissionGroups(
  count: number,
  overrides: Partial<PermissionGroup> = {}
): PermissionGroup[] {
  return Array.from({ length: count }, () => createPermissionGroup(overrides))
}

export function resetPermissionGroupFactory(): void {
  groupCounter = 0
}
