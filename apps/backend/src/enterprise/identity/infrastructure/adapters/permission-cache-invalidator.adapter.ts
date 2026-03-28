import { invalidatePermissionCache } from '@/auth/infra/guards/permission.guard'
import type { PermissionCacheInvalidatorPort } from '../../application/ports/permission-cache-invalidator.port'

export class PermissionCacheInvalidatorAdapter implements PermissionCacheInvalidatorPort {
  invalidateByUserId(userId: string): void {
    invalidatePermissionCache(userId)
  }
}
