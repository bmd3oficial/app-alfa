/**
 * Guards Index
 *
 * Centralized exports for all authentication and authorization guards.
 *
 * Available guards:
 * - permissionGuard: Check if user has specific permissions (e.g., 'view_users', 'create_users')
 * - roleGuard: Check if user belongs to specific permission groups (e.g., 'Admin', 'Manager')
 */

// Permission Guard - Check individual permissions
export {
  checkUserPermissions,
  clearPermissionCache,
  invalidatePermissionCache,
  permissionGuard,
} from './permission.guard'

// Role Guard - Check permission group membership
export {
  checkUserHasAllRoles,
  checkUserRoles,
  clearRoleCache,
  getUserRoles,
  invalidateRoleCache,
  roleGuard,
} from './role.guard'
