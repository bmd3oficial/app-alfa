import { mock } from 'bun:test'
import type { PermissionCacheInvalidatorPort } from '@/enterprise/identity/application/ports/permission-cache-invalidator.port'

export function createMockPermissionCacheInvalidator(): PermissionCacheInvalidatorPort & {
  _reset: () => void
  _getInvalidatedUserIds: () => string[]
} {
  const invalidatedUserIds: string[] = []

  const mockInvalidator: PermissionCacheInvalidatorPort = {
    invalidateByUserId: mock((userId: string) => {
      invalidatedUserIds.push(userId)
    }),
  }

  return {
    ...mockInvalidator,
    _reset: () => {
      invalidatedUserIds.length = 0
      ;(mockInvalidator.invalidateByUserId as ReturnType<typeof mock>).mockClear()
    },
    _getInvalidatedUserIds: () => [...invalidatedUserIds],
  }
}
