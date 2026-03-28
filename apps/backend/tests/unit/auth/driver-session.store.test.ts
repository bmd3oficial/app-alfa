import { beforeEach, describe, expect, it, mock } from 'bun:test'
import {
  clearDriverSessions,
  type DriverProfile,
  forceRefreshDriverProfile,
  getDriverProfile,
  removeDriverSession,
  storeDriverSession,
} from '@/auth/infra/driver-session.store'

const makeDriverProfile = (overrides?: Partial<DriverProfile>): DriverProfile => ({
  id: 1,
  nome: 'João Silva',
  email: 'joao@test.com',
  cpf: '12345678901',
  telefone: '11999999999',
  status: 'Ativo',
  ...overrides,
})

/**
 * Creates a mock Database that supports:
 * - select().from().where().limit() — returns driver rows
 * - insert().values().onConflictDoUpdate() — no-op
 * - delete().where() — no-op
 */
function makeMockDb(driver: DriverProfile | null) {
  const selectChain = {
    select: mock(() => selectChain),
    from: mock(() => selectChain),
    where: mock(() => selectChain),
    limit: mock(async () => (driver ? [driver] : [])),
  }

  const insertChain = {
    values: mock(() => insertChain),
    onConflictDoUpdate: mock(async () => undefined),
  }

  const deleteChain = {
    where: mock(async () => undefined),
  }

  const db = {
    ...selectChain,
    insert: mock(() => insertChain),
    delete: mock(() => deleteChain),
  }

  return db as any
}

describe('Driver Session Store', () => {
  beforeEach(() => {
    clearDriverSessions()
  })

  describe('storeDriverSession / getDriverProfile', () => {
    it('stores and retrieves a driver profile', async () => {
      const profile = makeDriverProfile()
      const db = makeMockDb(null)

      await storeDriverSession('token-1', profile, db)
      const result = await getDriverProfile('token-1', db)

      expect(result).toEqual(profile)
      expect(result!.nome).toBe('João Silva')
    })

    it('returns null for unknown token', async () => {
      const db = makeMockDb(null)

      // DB fallback also returns empty
      const selectChain = {
        select: mock(() => selectChain),
        from: mock(() => selectChain),
        where: mock(() => selectChain),
        limit: mock(async () => []),
      }
      const dbEmpty = { ...selectChain, insert: mock(() => ({})), delete: mock(() => ({ where: mock(async () => undefined) })) } as any

      const result = await getDriverProfile('unknown-token', dbEmpty)

      expect(result).toBeNull()
    })
  })

  describe('session expiry', () => {
    it('returns non-null for freshly stored session', async () => {
      const profile = makeDriverProfile()
      const db = makeMockDb(null)

      await storeDriverSession('token-expired', profile, db)

      // A freshly stored token should work
      const result = await getDriverProfile('token-expired', db)
      expect(result).not.toBeNull()
    })
  })

  describe('removeDriverSession', () => {
    it('removes a stored session', async () => {
      const profile = makeDriverProfile()
      const db = makeMockDb(null)

      // DB fallback returns empty for lookup
      const selectChain = {
        select: mock(() => selectChain),
        from: mock(() => selectChain),
        where: mock(() => selectChain),
        limit: mock(async () => []),
      }
      const dbForLookup = {
        ...selectChain,
        insert: mock(() => ({ values: mock(() => ({ onConflictDoUpdate: mock(async () => undefined) })) })),
        delete: mock(() => ({ where: mock(async () => undefined) })),
      } as any

      await storeDriverSession('token-remove', profile, dbForLookup)
      await removeDriverSession('token-remove', dbForLookup)

      const result = await getDriverProfile('token-remove', dbForLookup)
      expect(result).toBeNull()
    })

    it('does nothing for non-existent token', async () => {
      const db = makeMockDb(null)
      // Should not throw
      await removeDriverSession('non-existent', db)
    })
  })

  describe('clearDriverSessions', () => {
    it('clears all stored sessions from cache', async () => {
      const db = makeMockDb(null)
      // DB fallback returns empty
      const selectChain = {
        select: mock(() => selectChain),
        from: mock(() => selectChain),
        where: mock(() => selectChain),
        limit: mock(async () => []),
      }
      const dbEmpty = {
        ...selectChain,
        insert: mock(() => ({ values: mock(() => ({ onConflictDoUpdate: mock(async () => undefined) })) })),
        delete: mock(() => ({ where: mock(async () => undefined) })),
      } as any

      await storeDriverSession('token-a', makeDriverProfile({ id: 1 }), dbEmpty)
      await storeDriverSession('token-b', makeDriverProfile({ id: 2 }), dbEmpty)

      clearDriverSessions()

      // Cache cleared, DB fallback returns empty → null
      expect(await getDriverProfile('token-a', dbEmpty)).toBeNull()
      expect(await getDriverProfile('token-b', dbEmpty)).toBeNull()
    })
  })

  describe('profile refresh from DB', () => {
    it('returns cached profile without hitting DB when fresh', async () => {
      const profile = makeDriverProfile()
      const db = makeMockDb(profile)

      await storeDriverSession('token-refresh', profile, db)

      // Reset mock call counts after store
      db.limit.mockClear()

      // First call should return cached profile (no DB query for drivers table)
      const result = await getDriverProfile('token-refresh', db)
      expect(result).toEqual(profile)
      // db.limit should NOT have been called since profile is fresh in cache
      expect(db.limit).not.toHaveBeenCalled()
    })
  })

  describe('forceRefreshDriverProfile', () => {
    it('returns null for unknown token', async () => {
      const db = makeMockDb(null)
      // DB fallback for session lookup returns empty
      const selectChain = {
        select: mock(() => selectChain),
        from: mock(() => selectChain),
        where: mock(() => selectChain),
        limit: mock(async () => []),
      }
      const dbEmpty = { ...selectChain, insert: mock(() => ({})), delete: mock(() => ({ where: mock(async () => undefined) })) } as any

      const result = await forceRefreshDriverProfile('unknown', dbEmpty)
      expect(result).toBeNull()
    })

    it('refreshes profile from DB for valid token', async () => {
      const originalProfile = makeDriverProfile({ nome: 'Original' })
      const updatedProfile = makeDriverProfile({ nome: 'Updated' })

      const storeDb = makeMockDb(null)
      await storeDriverSession('token-force', originalProfile, storeDb)

      const refreshDb = makeMockDb(updatedProfile)
      const result = await forceRefreshDriverProfile('token-force', refreshDb)
      expect(result).toEqual(updatedProfile)
    })

    it('invalidates session when driver is no longer active', async () => {
      const profile = makeDriverProfile()
      const storeDb = makeMockDb(null)
      await storeDriverSession('token-deactivated', profile, storeDb)

      const inactiveDb = makeMockDb(null) // Driver not found / inactive
      const result = await forceRefreshDriverProfile('token-deactivated', inactiveDb)
      expect(result).toBeNull()

      // Session should be removed from cache too
      const selectChain = {
        select: mock(() => selectChain),
        from: mock(() => selectChain),
        where: mock(() => selectChain),
        limit: mock(async () => []),
      }
      const dbEmpty = {
        ...selectChain,
        insert: mock(() => ({})),
        delete: mock(() => ({ where: mock(async () => undefined) })),
      } as any
      const afterResult = await getDriverProfile('token-deactivated', dbEmpty)
      expect(afterResult).toBeNull()
    })
  })
})
