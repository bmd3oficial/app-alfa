#!/usr/bin/env bun
/**
 * Sequential Test Runner
 *
 * Runs test suites in the correct order to avoid cross-file database conflicts.
 * bun test runs files in parallel by default, but DB-dependent tests (integration
 * and E2E) use cleanTables() which deletes ALL data, interfering with other files.
 *
 * Strategy:
 * 1. Unit tests: run in parallel (no DB access, safe)
 * 2. Integration tests: run ONE FILE AT A TIME (DB access, cleanTables)
 * 3. E2E tests: run ONE FILE AT A TIME (DB access, cleanTables)
 *
 * Usage:
 *   bun run scripts/run-tests.ts           # all tests
 *   bun run scripts/run-tests.ts --unit    # unit only
 *   bun run scripts/run-tests.ts --integration  # integration only
 *   bun run scripts/run-tests.ts --e2e     # E2E only
 */

import { $ } from 'bun'
import { readdir, readFile, writeFile, unlink } from 'node:fs/promises'
import { unlinkSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = import.meta.dir.replace('/scripts', '')
const args = process.argv.slice(2)
const runUnit = args.length === 0 || args.includes('--unit')
const runIntegration = args.length === 0 || args.includes('--integration')
const runE2e = args.length === 0 || args.includes('--e2e')
const bail = args.includes('--bail')

/**
 * PID-based lockfile to prevent concurrent test runners.
 * Multiple processes running tests against the same DB simultaneously
 * causes DELETE cleanup to destroy data other processes depend on.
 *
 * This only protects against concurrent run-tests.ts invocations.
 * Direct `bun test` invocations are NOT protected - always use this runner.
 */
const LOCK_FILE = join(ROOT, '.test-runner.lock')

function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0) // Signal 0 checks existence without killing
    return true
  } catch {
    return false
  }
}

async function acquireTestLock(): Promise<void> {
  const maxWait = 300_000 // 5 minutes max wait
  const pollInterval = 2_000 // Check every 2 seconds
  const startTime = Date.now()

  while (true) {
    try {
      const content = await readFile(LOCK_FILE, 'utf-8')
      const ownerPid = Number.parseInt(content.trim(), 10)

      if (Number.isNaN(ownerPid) || !isProcessAlive(ownerPid)) {
        // Stale lock from a dead process, take over
        break
      }

      // Another runner is active
      if (Date.now() - startTime > maxWait) {
        console.error(`ERROR: Another test runner (PID ${ownerPid}) has held the lock for over 5 minutes.`)
        console.error(`If that process is stuck, delete ${LOCK_FILE} manually.`)
        process.exit(1)
      }

      const waited = Math.round((Date.now() - startTime) / 1000)
      console.log(`Waiting for test runner PID ${ownerPid} to finish... (${waited}s)`)
      await new Promise((r) => setTimeout(r, pollInterval))
    } catch {
      // Lock file doesn't exist, we can proceed
      break
    }
  }

  await writeFile(LOCK_FILE, String(process.pid))
}

async function releaseTestLock(): Promise<void> {
  try {
    await unlink(LOCK_FILE)
  } catch {
    // Already cleaned up
  }
}

let totalPass = 0
let totalFail = 0
let totalFiles = 0
const failedFiles: string[] = []
const KILL_CONNECTIONS_SCRIPT = join(ROOT, 'scripts/kill-test-connections.ts')


/**
 * Clean the test database between sequential test files.
 * Each file starts with a clean DB to prevent cross-file contamination.
 *
 * Delegates to the standalone clean-test-db.ts script which runs in a
 * separate process. This avoids issues where pg_terminate_backend from
 * the orchestrator process interferes with test subprocess connections.
 *
 * The script: kills stale connections, waits for them to close, then
 * TRUNCATE CASCADE all tables atomically (with DELETE fallback).
 */
async function cleanTestDatabase(): Promise<void> {
  const cleanScript = join(ROOT, 'scripts/clean-test-db.ts')
  await $`bun ${cleanScript}`.cwd(ROOT).quiet().nothrow()
}

/**
 * Kill all connections to the test database.
 * Called between test categories (e.g., after unit tests finish) to ensure
 * stale connections from the previous category don't interfere with the next.
 */
async function killAllTestConnections(): Promise<void> {
  await $`bun ${KILL_CONNECTIONS_SCRIPT}`.cwd(ROOT).quiet().nothrow()
}

async function findTestFiles(dir: string): Promise<string[]> {
  const files: string[] = []
  const entries = await readdir(dir, { withFileTypes: true, recursive: true })
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.test.ts')) {
      files.push(join(entry.parentPath || dir, entry.name))
    }
  }
  return files.sort()
}

async function runTestFile(file: string): Promise<{ pass: number; fail: number }> {
  const relPath = relative(ROOT, file)
  const result = await $`bun test ./${relPath}`.cwd(ROOT).quiet().nothrow()
  const output = result.stdout.toString() + result.stderr.toString()

  // Parse pass/fail counts from bun test output
  const passMatch = output.match(/(\d+)\s+pass/)
  const failMatch = output.match(/(\d+)\s+fail/)
  const pass = passMatch ? Number.parseInt(passMatch[1], 10) : 0
  const fail = failMatch ? Number.parseInt(failMatch[1], 10) : 0

  if (fail > 0) {
    console.log(`  FAIL  ${relPath} (${pass} pass, ${fail} fail)`)
    failedFiles.push(relPath)
  } else {
    console.log(`  PASS  ${relPath} (${pass} pass)`)
  }

  totalPass += pass
  totalFail += fail
  totalFiles++

  return { pass, fail }
}

async function runCategory(name: string, dir: string, sequential: boolean) {
  console.log(`\n--- ${name} ---`)
  const files = await findTestFiles(dir)

  if (files.length === 0) {
    console.log('  No test files found.')
    return
  }

  if (sequential) {
    // Run each file one at a time with DB cleanup between files
    for (const file of files) {
      await cleanTestDatabase()
      const { fail } = await runTestFile(file)
      if (bail && fail > 0) {
        console.log('\nBailing after first failure.')
        return
      }
    }
  } else {
    // Run all files in parallel (safe for unit tests)
    const relPaths = files.map((f) => `./${relative(ROOT, f)}`)
    const result = await $`bun test ${relPaths}`.cwd(ROOT).quiet().nothrow()
    const output = result.stdout.toString() + result.stderr.toString()

    const passMatch = output.match(/(\d+)\s+pass/)
    const failMatch = output.match(/(\d+)\s+fail/)
    const filesMatch = output.match(/Ran\s+\d+\s+tests across\s+(\d+)\s+file/)
    const pass = passMatch ? Number.parseInt(passMatch[1], 10) : 0
    const fail = failMatch ? Number.parseInt(failMatch[1], 10) : 0
    const fileCount = filesMatch ? Number.parseInt(filesMatch[1], 10) : files.length

    totalPass += pass
    totalFail += fail
    totalFiles += fileCount

    if (fail > 0) {
      console.log(`  ${pass} pass, ${fail} fail across ${fileCount} files`)
    } else {
      console.log(`  ${pass} pass across ${fileCount} files`)
    }
  }
}

// Acquire exclusive lock before running any tests
if (runIntegration || runE2e) {
  await acquireTestLock()
  // Ensure lock is released on exit (normal, error, or signal)
  process.on('exit', () => {
    try {
      unlinkSync(LOCK_FILE)
    } catch { /* ignore */ }
  })
  process.on('SIGINT', () => process.exit(130))
  process.on('SIGTERM', () => process.exit(143))
}

const startTime = Date.now()

if (runUnit) {
  await runCategory('Unit Tests (parallel)', join(ROOT, 'tests/unit'), false)
}

// Kill stale DB connections left by unit tests before starting DB-dependent tests.
// Unit tests load preload.ts which creates DB connections even though unit tests
// don't use the database. These idle connections interfere with integration/E2E tests.
if (runUnit && (runIntegration || runE2e)) {
  await killAllTestConnections()
}

if (runIntegration) {
  await runCategory('Integration Tests (sequential)', join(ROOT, 'tests/integration'), true)
}

// Kill stale connections between integration and E2E categories
if (runIntegration && runE2e) {
  await killAllTestConnections()
}

if (runE2e) {
  await runCategory('E2E Tests (sequential)', join(ROOT, 'tests/e2e'), true)
}

const elapsed = ((Date.now() - startTime) / 1000).toFixed(1)

console.log(`\n========================================`)
console.log(`Total: ${totalPass} pass, ${totalFail} fail across ${totalFiles} files [${elapsed}s]`)
if (failedFiles.length > 0) {
  console.log(`\nFailed files:`)
  for (const f of failedFiles) {
    console.log(`  - ${f}`)
  }
}
console.log(`========================================`)

await releaseTestLock()
process.exit(totalFail > 0 ? 1 : 0)
