/**
 * Test Preload Script
 *
 * Loaded automatically before every test file via bunfig.toml [test].preload.
 *
 * Responsibilities:
 * 1. Override DATABASE_URL to point to alfadb_test (not the main alfadb)
 * 2. Set default test/hook timeout to 15s (TRUNCATE CASCADE on 48 tables takes 2-4s)
 * 3. Set auth secrets for test app initialization
 */

import { setDefaultTimeout } from 'bun:test'

// ---------------------------------------------------------------------------
// 1. Environment overrides
// ---------------------------------------------------------------------------
const TEST_DB_URL =
  process.env.TEST_DATABASE_URL || 'postgres://alfa:alfapassword@localhost:5433/alfadb_test'

process.env.TEST_DATABASE_URL = TEST_DB_URL
process.env.DATABASE_URL = TEST_DB_URL
process.env.NODE_ENV = 'test'
process.env.BETTER_AUTH_SECRET ??= 'test-secret-key-for-testing-only'
process.env.BETTER_AUTH_URL ??= 'http://localhost:4000'

// ---------------------------------------------------------------------------
// 2. Default timeout for tests AND hooks (beforeEach, afterEach, etc.)
//    API contract tests with full cleanup + setup need ~8s per test.
//    Setting to 30s to accommodate worst-case scenarios.
// ---------------------------------------------------------------------------
setDefaultTimeout(30_000)
