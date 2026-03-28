/**
 * Test Database Setup Script
 *
 * Creates the test database if it doesn't exist and pushes the schema.
 * Run this before integration/E2E tests: `bun run test:db:setup`
 *
 * Requires a running PostgreSQL instance (docker compose up -d db).
 */

import postgres from 'postgres'

const POSTGRES_HOST = process.env.POSTGRES_HOST ?? 'localhost'
const POSTGRES_PORT = parseInt(process.env.POSTGRES_PORT ?? '5433', 10)
const POSTGRES_USER = process.env.POSTGRES_USER ?? 'alfa'
const POSTGRES_PASSWORD = process.env.POSTGRES_PASSWORD ?? 'alfapassword'
const TEST_DB_NAME = process.env.TEST_DB_NAME ?? 'alfadb_test'

async function main() {
  console.log(`Setting up test database: ${TEST_DB_NAME}`)

  // Connect to the default 'postgres' database to create the test DB
  const adminSql = postgres({
    host: POSTGRES_HOST,
    port: POSTGRES_PORT,
    username: POSTGRES_USER,
    password: POSTGRES_PASSWORD,
    database: 'postgres',
    max: 1,
  })

  try {
    // Check if test database exists
    const result = await adminSql`
      SELECT 1 FROM pg_database WHERE datname = ${TEST_DB_NAME}
    `

    if (result.length === 0) {
      console.log(`Creating database "${TEST_DB_NAME}"...`)
      await adminSql.unsafe(`CREATE DATABASE "${TEST_DB_NAME}"`)
      console.log(`Database "${TEST_DB_NAME}" created.`)
    } else {
      console.log(`Database "${TEST_DB_NAME}" already exists.`)
    }
  } finally {
    await adminSql.end()
  }

  // Push schema using drizzle-kit
  console.log('Pushing schema to test database...')
  const pushResult = Bun.spawnSync({
    cmd: ['bun', 'run', 'db:push'],
    env: {
      ...process.env,
      DATABASE_URL: `postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@${POSTGRES_HOST}:${POSTGRES_PORT}/${TEST_DB_NAME}`,
    },
    cwd: import.meta.dir + '/..',
    stdout: 'inherit',
    stderr: 'inherit',
  })

  if (pushResult.exitCode !== 0) {
    console.error('Failed to push schema to test database')
    process.exit(1)
  }

  console.log('Test database setup complete.')
}

main().catch((error) => {
  console.error('Failed to setup test database:', error)
  process.exit(1)
})
