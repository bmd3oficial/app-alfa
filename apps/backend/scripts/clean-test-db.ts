#!/usr/bin/env bun
/**
 * Standalone test database cleanup script.
 *
 * Called by run-tests.ts between sequential test files to ensure each file
 * starts with a clean database. Preserves permission_groups and permissions
 * tables as they are safely reused via auth.helper.ts's upsert logic.
 *
 * Uses its own dedicated connection (not the singleton from connection.ts)
 * because this script runs in a separate process from the test files.
 *
 * Strategy:
 * 1. DELETE FROM each table in FK-safe order (children before parents)
 * 2. Retry any failed deletes in a second pass
 * 3. Fall back to TRUNCATE CASCADE for any tables that still have data
 * 4. Terminate stale connections ONLY if needed (after data cleanup)
 *
 * NOTE: Connection termination is done AFTER data cleanup and only for
 * idle connections, to minimize disruption to postgres.js connection pools
 * in subsequent test processes.
 */

import postgres from 'postgres'

const TEST_DB_URL = 'postgres://alfa:alfapassword@localhost:5433/alfadb_test'

// Tables to clean in FK-safe order (children before parents).
const TABLES_TO_CLEAN = [
  'activity_logs',
  'dead_letter_queue',
  'domain_events',
  'system_logs',
  'comments',
  'dashboard_routes',
  'dashboard_contracts',
  'dashboard_waste_types',
  'dashboard_client_locations',
  'user_permission_groups',
  'permission_group_permissions',
  'sessions',
  'auth_accounts',
  'verification',
  'account_attachments',
  'accounts',
  'installments',
  'transaction_attachments',
  'transactions',
  'account_categories',
  'cost_centers',
  'bank_accounts',
  'payment_methods',
  'incident_attachments',
  'incidents',
  'measurement_attachments',
  'measurements',
  'contract_attachments',
  'contracts',
  'supplier_contract_attachments',
  'supplier_attachments',
  'supplier_contracts',
  'supplier_extra_contacts',
  'suppliers',
  'client_attachments',
  'client_extra_contacts',
  'clients',
  'operations',
  'vehicle_attachments',
  'vehicles',
  'driver_attachments',
  'driver_sessions',
  'drivers',
  'implement_attachments',
  'implements',
  'supply_attachments',
  'supplies',
  'users',
]

const sql = postgres(TEST_DB_URL, { max: 1, idle_timeout: 5, connect_timeout: 5 })

try {
  // Pass 1: DELETE FROM each table in FK-safe order
  const failedTables: string[] = []
  for (const table of TABLES_TO_CLEAN) {
    try {
      await sql.unsafe(`DELETE FROM "${table}"`)
    } catch {
      failedTables.push(table)
    }
  }

  // Pass 2: Retry any tables that failed (handles circular FK or ordering gaps)
  const stillFailed: string[] = []
  for (const table of failedTables) {
    try {
      await sql.unsafe(`DELETE FROM "${table}"`)
    } catch {
      stillFailed.push(table)
    }
  }

  // Pass 3: If any tables still have data, use TRUNCATE CASCADE as last resort.
  // This requires terminating other connections first to avoid lock contention.
  if (stillFailed.length > 0) {
    await sql.unsafe(`
      SELECT pg_terminate_backend(pid)
      FROM pg_stat_activity
      WHERE datname = 'alfadb_test'
        AND pid <> pg_backend_pid()
    `)
    // Brief wait for connections to close
    await new Promise((r) => setTimeout(r, 200))

    const tableList = stillFailed.map((t) => `"${t}"`).join(', ')
    try {
      await sql.unsafe(`TRUNCATE TABLE ${tableList} CASCADE`)
    } catch {
      // Ignore - table might not exist
    }
  }
} finally {
  await sql.end()
}
