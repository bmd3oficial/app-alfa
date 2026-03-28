import { KurrentDBClient } from '@kurrent/kurrentdb-client'
import { createContextLogger } from '@/shared/infra/logging/logger'

const log = createContextLogger('KurrentDB')

let kurrentClient: KurrentDBClient | null = null

/**
 * Create KurrentDB client singleton
 *
 * @returns KurrentDB client instance
 *
 * @example
 * ```typescript
 * const client = createKurrentClient()
 * ```
 */
export function createKurrentClient(): KurrentDBClient {
  if (kurrentClient) {
    return kurrentClient
  }

  const connectionString =
    process.env.KURRENTDB_CONNECTION_STRING ?? 'kurrentdb://localhost:2113?tls=false'

  kurrentClient = KurrentDBClient.connectionString(connectionString)

  log.info({ connectionString }, 'KurrentDB client created')

  return kurrentClient
}

/**
 * Get existing KurrentDB client
 *
 * @returns KurrentDB client instance
 * @throws Error if client not initialized
 *
 * @example
 * ```typescript
 * const client = getKurrentClient()
 * ```
 */
export function getKurrentClient(): KurrentDBClient {
  if (!kurrentClient) {
    throw new Error('KurrentDB client not initialized. Call createKurrentClient() first.')
  }
  return kurrentClient
}

/**
 * Disconnect KurrentDB client and cleanup resources
 *
 * @example
 * ```typescript
 * await disconnectKurrentDB()
 * ```
 */
export async function disconnectKurrentDB(): Promise<void> {
  if (kurrentClient) {
    await kurrentClient.dispose()
    kurrentClient = null
    log.info('KurrentDB client disconnected')
  }
}
