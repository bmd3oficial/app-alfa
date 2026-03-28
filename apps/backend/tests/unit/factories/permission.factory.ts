import type { Permission } from '@/enterprise/identity/domain/permission-group.entity'

let permissionCounter = 0

export function createPermission(overrides: Partial<Permission> = {}): Permission {
  permissionCounter++
  return {
    id: overrides.id ?? permissionCounter,
    code: overrides.code ?? `permission_${permissionCounter}`,
    name: overrides.name ?? `Permission ${permissionCounter}`,
    description: overrides.description ?? null,
    module: overrides.module ?? 'default',
    createdAt: overrides.createdAt ?? new Date(),
  }
}

export function createPermissions(
  count: number,
  overrides: Partial<Permission> = {}
): Permission[] {
  return Array.from({ length: count }, () => createPermission(overrides))
}

export function resetPermissionFactory(): void {
  permissionCounter = 0
}
