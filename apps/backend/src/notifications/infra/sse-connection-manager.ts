import {
  SSE_CLEANUP_INTERVAL_MS,
  SSE_CONNECTION_STALE_TIMEOUT_MS,
  SSE_MAX_CONNECTIONS_PER_USER,
} from '@/shared/domain/constants/time'

export type SSECallback = (data: string) => void

interface SSEConnection {
  callback: SSECallback
  connectedAt: number
  lastActivityAt: number
}

export class SSEConnectionManager {
  private connections = new Map<string, SSEConnection[]>()
  private cleanupTimer: ReturnType<typeof setInterval> | null = null

  addConnection(userId: string, callback: SSECallback): void {
    let userConns = this.connections.get(userId)
    if (!userConns) {
      userConns = []
      this.connections.set(userId, userConns)
    }

    // Evict oldest connection if at max
    if (userConns.length >= SSE_MAX_CONNECTIONS_PER_USER) {
      const oldest = userConns.shift()
      if (oldest) {
        try {
          oldest.callback(JSON.stringify({ type: 'evicted' }))
        } catch {
          // Connection may already be closed
        }
      }
    }

    const now = Date.now()
    userConns.push({ callback, connectedAt: now, lastActivityAt: now })
  }

  removeConnection(userId: string, callback: SSECallback): void {
    const userConns = this.connections.get(userId)
    if (!userConns) return

    const idx = userConns.findIndex((c) => c.callback === callback)
    if (idx !== -1) {
      userConns.splice(idx, 1)
    }
    if (userConns.length === 0) {
      this.connections.delete(userId)
    }
  }

  markActivity(userId: string, callback: SSECallback): void {
    const userConns = this.connections.get(userId)
    if (!userConns) return

    const conn = userConns.find((c) => c.callback === callback)
    if (conn) {
      conn.lastActivityAt = Date.now()
    }
  }

  broadcast(userIds: string[], data: Record<string, unknown>): void {
    const payload = JSON.stringify(data)
    for (const userId of userIds) {
      const userConns = this.connections.get(userId)
      if (!userConns) continue

      for (const conn of userConns) {
        try {
          conn.callback(payload)
          conn.lastActivityAt = Date.now()
        } catch {
          // Connection may have been closed; ignore
        }
      }
    }
  }

  getConnectionCount(): number {
    let total = 0
    for (const conns of this.connections.values()) {
      total += conns.length
    }
    return total
  }

  startCleanup(): void {
    if (this.cleanupTimer) return
    this.cleanupTimer = setInterval(() => this.cleanupStaleConnections(), SSE_CLEANUP_INTERVAL_MS)
    this.cleanupTimer.unref()
  }

  stopCleanup(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }

  private cleanupStaleConnections(): void {
    const now = Date.now()
    for (const [userId, conns] of this.connections.entries()) {
      const active = conns.filter((c) => now - c.lastActivityAt < SSE_CONNECTION_STALE_TIMEOUT_MS)
      if (active.length === 0) {
        this.connections.delete(userId)
      } else if (active.length < conns.length) {
        this.connections.set(userId, active)
      }
    }
  }
}

let globalSSEManager: SSEConnectionManager | null = null

export function getGlobalSSEManager(): SSEConnectionManager {
  if (!globalSSEManager) {
    globalSSEManager = new SSEConnectionManager()
  }
  return globalSSEManager
}
