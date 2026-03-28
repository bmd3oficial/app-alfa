import { and, eq, lt } from 'drizzle-orm'
import {
  DRIVER_PROFILE_REFRESH_TTL_MS,
  DRIVER_SESSION_CACHE_MAX_ENTRIES,
  DRIVER_SESSION_CLEANUP_INTERVAL_MS,
  DRIVER_TOKEN_EXPIRY_MS,
} from '@/shared/domain/constants'
import type { Database } from '@/shared/infra/database/connection'
import { drivers, driverSessions as driverSessionsTable } from '@/shared/infra/database/schema/fleet'

export interface DriverProfile {
  id: number
  nome: string
  email: string
  cpf: string
  telefone: string
  status: string
}

interface DriverSessionEntry {
  profile: DriverProfile
  profileRefreshedAt: number
  expiresAt: number
}

// In-memory read-through cache (DB is the source of truth)
const sessionCache = new Map<string, DriverSessionEntry>()

// Periodic cleanup of expired sessions from cache and DB
let cleanupDb: Database | null = null

const cleanupTimer = setInterval(async () => {
  const now = Date.now()

  // Evict expired entries from in-memory cache
  for (const [token, session] of sessionCache) {
    if (session.expiresAt <= now) {
      sessionCache.delete(token)
    }
  }

  // Delete expired rows from DB (best-effort)
  if (cleanupDb) {
    try {
      await cleanupDb.delete(driverSessionsTable).where(lt(driverSessionsTable.expiresAt, new Date()))
    } catch {
      // Ignore cleanup failures
    }
  }
}, DRIVER_SESSION_CLEANUP_INTERVAL_MS)
cleanupTimer.unref()

/**
 * Stores a driver session in both DB (source of truth) and in-memory cache.
 */
export async function storeDriverSession(
  token: string,
  profile: DriverProfile,
  db: Database
): Promise<void> {
  cleanupDb = db
  const now = Date.now()
  const expiresAt = new Date(now + DRIVER_TOKEN_EXPIRY_MS)

  // Persist to DB (upsert by token)
  await db
    .insert(driverSessionsTable)
    .values({
      token,
      driverId: profile.id,
      expiresAt,
    })
    .onConflictDoUpdate({
      target: driverSessionsTable.token,
      set: { driverId: profile.id, expiresAt },
    })

  // FIFO eviction if cache is at max capacity
  if (sessionCache.size >= DRIVER_SESSION_CACHE_MAX_ENTRIES && !sessionCache.has(token)) {
    const firstKey = sessionCache.keys().next().value
    if (firstKey) sessionCache.delete(firstKey)
  }

  sessionCache.set(token, {
    profile,
    profileRefreshedAt: now,
    expiresAt: now + DRIVER_TOKEN_EXPIRY_MS,
  })
}

/**
 * Removes a driver session from both DB and in-memory cache.
 */
export async function removeDriverSession(token: string, db: Database): Promise<void> {
  sessionCache.delete(token)
  await db.delete(driverSessionsTable).where(eq(driverSessionsTable.token, token))
}

export function clearDriverSessions(): void {
  sessionCache.clear()
}

export function getDriverSessionCount(): number {
  return sessionCache.size
}

/**
 * Gets a driver profile from session.
 * Read-through: checks in-memory cache first, falls back to DB.
 */
export async function getDriverProfile(token: string, db: Database): Promise<DriverProfile | null> {
  cleanupDb = db
  const now = Date.now()

  // 1. Check in-memory cache first
  const cached = sessionCache.get(token)
  if (cached) {
    if (now > cached.expiresAt) {
      sessionCache.delete(token)
      return null
    }
    if (now - cached.profileRefreshedAt < DRIVER_PROFILE_REFRESH_TTL_MS) {
      return cached.profile
    }
    // Profile TTL expired, refresh from DB
    return refreshDriverProfile(token, cached.profile.id, db)
  }

  // 2. Cache miss — look up session in DB
  const dbSession = await db
    .select()
    .from(driverSessionsTable)
    .where(eq(driverSessionsTable.token, token))
    .limit(1)

  const row = dbSession[0]
  if (!row || row.expiresAt < new Date()) {
    // Session expired or not found
    if (row) {
      await db.delete(driverSessionsTable).where(eq(driverSessionsTable.id, row.id))
    }
    return null
  }

  // 3. Session exists in DB — load driver profile and populate cache
  return refreshDriverProfile(token, row.driverId, db)
}

async function refreshDriverProfile(
  token: string,
  driverId: number,
  db: Database
): Promise<DriverProfile | null> {
  const result = await db
    .select({
      id: drivers.id,
      nome: drivers.nome,
      email: drivers.email,
      cpf: drivers.cpf,
      telefone: drivers.telefone,
      status: drivers.status,
    })
    .from(drivers)
    .where(and(eq(drivers.id, driverId), eq(drivers.status, 'Ativo')))
    .limit(1)

  const driver = result[0]
  if (!driver) {
    sessionCache.delete(token)
    await db.delete(driverSessionsTable).where(eq(driverSessionsTable.token, token))
    return null
  }

  // Update or create cache entry
  const existing = sessionCache.get(token)
  if (existing) {
    existing.profile = driver
    existing.profileRefreshedAt = Date.now()
  } else {
    // Populate cache from DB session
    const dbSession = await db
      .select()
      .from(driverSessionsTable)
      .where(eq(driverSessionsTable.token, token))
      .limit(1)

    if (dbSession[0]) {
      sessionCache.set(token, {
        profile: driver,
        profileRefreshedAt: Date.now(),
        expiresAt: dbSession[0].expiresAt.getTime(),
      })
    }
  }

  return driver
}

export async function forceRefreshDriverProfile(
  token: string,
  db: Database
): Promise<DriverProfile | null> {
  const cached = sessionCache.get(token)

  if (cached) {
    if (Date.now() > cached.expiresAt) {
      sessionCache.delete(token)
      return null
    }
    return refreshDriverProfile(token, cached.profile.id, db)
  }

  // Cache miss — look up in DB
  const dbSession = await db
    .select()
    .from(driverSessionsTable)
    .where(eq(driverSessionsTable.token, token))
    .limit(1)

  const row = dbSession[0]
  if (!row || row.expiresAt < new Date()) return null

  return refreshDriverProfile(token, row.driverId, db)
}
