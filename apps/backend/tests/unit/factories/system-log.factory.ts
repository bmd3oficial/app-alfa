import type { SystemLog } from '@/system-logs/domain/system-log.entity'

let counter = 0

export function resetSystemLogFactory(): void {
  counter = 0
}

export function createSystemLog(overrides: Partial<SystemLog> = {}): SystemLog {
  counter++
  return {
    id: overrides.id ?? counter,
    userId: overrides.userId ?? `user-${counter}`,
    action: overrides.action ?? `action-${counter}`,
    module: overrides.module ?? `module-${counter}`,
    description: overrides.description ?? null,
    ipAddress: overrides.ipAddress ?? null,
    userAgent: overrides.userAgent ?? null,
    entityType: overrides.entityType ?? null,
    entityId: overrides.entityId ?? null,
    oldValues: overrides.oldValues ?? null,
    newValues: overrides.newValues ?? null,
    createdAt: overrides.createdAt ?? new Date(),
  }
}
