export interface PermissionCacheInvalidatorPort {
  invalidateByUserId(userId: string): void
}
