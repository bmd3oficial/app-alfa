#!/usr/bin/env bun
/**
 * Kill all connections to the test database.
 *
 * Called by run-tests.ts between test categories (unit -> integration -> E2E)
 * to terminate stale connections left by the previous category's test processes.
 * Without this, idle connections from unit tests (created via preload.ts) compete
 * with integration tests for database access, causing flaky failures.
 */

import postgres from 'postgres'

const TEST_DB_URL = 'postgres://alfa:alfapassword@localhost:5433/alfadb_test'

const sql = postgres(TEST_DB_URL, { max: 1, idle_timeout: 5, connect_timeout: 5 })

try {
  await sql.unsafe(`
    SELECT pg_terminate_backend(pid)
    FROM pg_stat_activity
    WHERE datname = 'alfadb_test'
      AND pid <> pg_backend_pid()
  `)
} finally {
  await sql.end()
}
