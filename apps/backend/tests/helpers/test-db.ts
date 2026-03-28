/**
 * Test Database Helper
 *
 * Provides database connection and cleanup utilities for integration and E2E tests.
 *
 * IMPORTANT: Reuses the singleton `db` from connection.ts to avoid dual-connection
 * deadlocks. The preload.ts script sets DATABASE_URL to alfadb_test before any
 * module loads, so the singleton already connects to the correct test database.
 */

import { sql } from 'drizzle-orm'
import { type Database, db } from '@/shared/infra/database/connection'
import * as schema from '@/shared/infra/database/schema'

// Tables to clean in order (respecting FK constraints)
const TABLES_TO_CLEAN = [
  // System tables (no FK to others except users)
  'activity_logs',
  'dead_letter_queue',
  'domain_events',
  'system_logs',
  'comments',
  'dashboard_routes',
  'dashboard_contracts',
  'dashboard_waste_types',
  'dashboard_client_locations',

  // Permission relationships (full cleanup: assignments, group-permission links, groups, permissions)
  'user_permission_groups',
  'permission_group_permissions',

  // Auth relationships
  'sessions',
  'auth_accounts',
  'verification',

  // Finance tables (attachments before accounts, before transactions)
  'account_attachments',
  'accounts',
  'installments',
  'transaction_attachments',
  'transactions',

  // Finance catalog tables
  'account_categories',
  'cost_centers',
  'bank_accounts',
  'payment_methods',

  // Incident tables (attachments before incidents)
  'incident_attachments',
  'incidents',

  // Contract and measurement-related tables (must be before contracts and clients)
  'measurement_attachments',
  'measurements',
  'contract_attachments',
  'contracts',

  // Attachment tables (must be before their parent tables)
  'supplier_contract_attachments',
  'supplier_attachments',
  'supplier_contracts',
  'supplier_extra_contacts',
  'suppliers',
  'client_attachments',
  'client_extra_contacts',
  'clients',

  // Operations (before fleet and clients due to FK references)
  'operations',

  // Fleet tables (attachments before main tables)
  'vehicle_attachments',
  'vehicles',
  'driver_attachments',
  'driver_sessions',
  'drivers',
  'implement_attachments',
  'implements',
  'supply_attachments',
  'supplies',

  // NOTE: permission_groups and permissions are NOT cleaned here.
  // They accumulate but are safely reused via auth.helper.ts's upsert logic.
  // Cleaning them causes cross-file failures when tests run in parallel.

  // Users (last, as many tables reference it)
  'users',
]

let initialized = false

/**
 * Setup test database connection.
 * Call this in beforeAll() of your test suite.
 *
 * Reuses the singleton `db` from connection.ts. The preload.ts script ensures
 * DATABASE_URL points to alfadb_test before the singleton is created.
 */
export async function setupTestDb(): Promise<Database> {
  if (!initialized) {
    // Verify the connection works on first call, with retry for CONNECTION_CLOSED
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await db.execute(sql`SELECT 1`)
        initialized = true
        return db
      } catch (error: unknown) {
        const pgError = error as { errno?: string; code?: string }
        if (
          (pgError.errno === 'CONNECTION_CLOSED' || pgError.code === 'CONNECTION_CLOSED') &&
          attempt < 2
        ) {
          // postgres.js will transparently reconnect on next attempt
          await new Promise((r) => setTimeout(r, 100))
          continue
        }
        throw new Error(`Failed to connect to test database: ${error}`)
      }
    }
  }

  return db
}

/**
 * Get the current test database instance.
 * Returns the singleton db from connection.ts.
 */
export function getTestDb(): Database {
  return db
}

/**
 * Clean all tables in the database.
 * Call this in beforeEach() for test isolation.
 *
 * Uses DELETE FROM statements in FK-respecting order (children before parents).
 * DELETE only acquires RowExclusiveLock which is compatible with concurrent reads.
 *
 * Two-pass approach: first pass deletes child tables, second pass retries any
 * that failed due to FK violations from stale data in other tables.
 *
 * WARNING: This deletes ALL data including auth tables. Prefer
 * cleanSpecificTables() to only clean tables relevant to your test.
 */
export async function cleanTables(): Promise<void> {
  const db = getTestDb()

  // Warmup: force pool to establish a healthy connection before DELETEs.
  for (let warmup = 0; warmup < 3; warmup++) {
    try {
      await db.execute(sql`SELECT 1`)
      break
    } catch {
      await new Promise((r) => setTimeout(r, 50 * (warmup + 1)))
    }
  }

  const failedTables: string[] = []
  for (const table of TABLES_TO_CLEAN) {
    let deleted = false
    for (let attempt = 0; attempt < 3 && !deleted; attempt++) {
      try {
        await db.execute(sql.raw(`DELETE FROM "${table}"`))
        deleted = true
      } catch (error: unknown) {
        const pgError = error as { code?: string; errno?: string }
        if (pgError.code === '42P01') {
          // Table doesn't exist, safe to ignore
          deleted = true
        } else if (
          (pgError.errno === 'CONNECTION_CLOSED' || pgError.code === 'CONNECTION_CLOSED') &&
          attempt < 2
        ) {
          // postgres.js reconnects transparently; brief delay helps pool stabilize
          await new Promise((r) => setTimeout(r, 50 * (attempt + 1)))
        } else if (attempt === 2) {
          failedTables.push(table)
        }
      }
    }
  }
  // Second pass for FK-related failures
  for (const table of failedTables) {
    try {
      await db.execute(sql.raw(`DELETE FROM "${table}"`))
    } catch {
      // Accept partial cleanup
    }
  }
}

/**
 * Clean specific tables between tests.
 * Useful when you only need to clean certain tables.
 *
 * Uses DELETE FROM instead of TRUNCATE to avoid AccessExclusiveLock contention.
 * DELETE only acquires RowExclusiveLock which is compatible with concurrent reads.
 *
 * Tables are deleted in the order provided. Callers must list child tables
 * (those with FK references) before parent tables to avoid FK violations.
 *
 * Starts with a warmup query to force the pool to establish healthy connections,
 * preventing CONNECTION_CLOSED errors during the actual DELETE operations.
 *
 * Two-pass approach:
 * - First pass attempts DELETE for each table with CONNECTION_CLOSED retry
 * - Second pass retries any tables that failed due to FK violations
 */
export async function cleanSpecificTables(tableNames: string[]): Promise<void> {
  const db = getTestDb()

  if (tableNames.length === 0) return

  // Warmup: force pool to establish a healthy connection before DELETEs.
  // This flushes any stale/broken connections from previous operations.
  for (let warmup = 0; warmup < 3; warmup++) {
    try {
      await db.execute(sql`SELECT 1`)
      break
    } catch {
      await new Promise((r) => setTimeout(r, 50 * (warmup + 1)))
    }
  }

  const failedTables: string[] = []
  for (const tableName of tableNames) {
    let deleted = false
    for (let attempt = 0; attempt < 3 && !deleted; attempt++) {
      try {
        await db.execute(sql.raw(`DELETE FROM "${tableName}"`))
        deleted = true
      } catch (error: unknown) {
        const pgError = error as { errno?: string; code?: string }
        if (pgError.code === '42P01') {
          // Table doesn't exist, safe to ignore
          deleted = true
        } else if (
          (pgError.errno === 'CONNECTION_CLOSED' || pgError.code === 'CONNECTION_CLOSED') &&
          attempt < 2
        ) {
          // postgres.js reconnects transparently; brief delay helps pool stabilize
          await new Promise((r) => setTimeout(r, 50 * (attempt + 1)))
        } else if (attempt === 2) {
          // Last attempt failed, track for second pass
          failedTables.push(tableName)
        }
      }
    }
  }
  // Second pass for FK-related failures
  for (const tableName of failedTables) {
    try {
      await db.execute(sql.raw(`DELETE FROM "${tableName}"`))
    } catch {
      // Accept partial cleanup on second failure
    }
  }
}

/**
 * Teardown test database connection.
 * Call this in afterAll() of your test suite.
 *
 * NOTE: With the singleton pattern from connection.ts, we don't close
 * the connection to allow cleanup hooks to run if needed.
 */
export async function teardownTestDb(): Promise<void> {
  // Connection is managed by connection.ts singleton
  // No explicit teardown needed
}

/**
 * Execute raw SQL in the test database.
 * Useful for seeding test data or complex setup.
 */
export async function executeRawSql(sqlString: string): Promise<unknown> {
  const db = getTestDb()
  return db.execute(sql.raw(sqlString))
}

/**
 * Recommended timeout (ms) for beforeEach hooks that call cleanTables().
 * DELETE cascade completes in < 1s typically.
 * Default bun:test timeout of 30s set in preload.ts is more than sufficient.
 * Usage: beforeEach(async () => { await cleanTables() }, CLEAN_TIMEOUT)
 */
export const CLEAN_TIMEOUT = 5000

// Export schema for use in tests
export { schema }

// Export database type for type annotations
export type TestDatabase = Database
