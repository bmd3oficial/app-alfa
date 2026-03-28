import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required')
}

const isTest = process.env.NODE_ENV === 'test'

const client = postgres(connectionString, {
  ...(isTest
    ? {
        prepare: false,
        max: 10,
        idle_timeout: 5,
        connect_timeout: 10,
        max_lifetime: 30,
        onnotice: () => {},
      }
    : {
        max: parseInt(process.env.DB_POOL_MAX ?? '20', 10),
        idle_timeout: parseInt(process.env.DB_IDLE_TIMEOUT ?? '300', 10),
        connect_timeout: parseInt(process.env.DB_CONNECT_TIMEOUT ?? '30', 10),
        max_lifetime: parseInt(process.env.DB_MAX_LIFETIME ?? '3600', 10),
        connection: {
          statement_timeout: parseInt(process.env.DB_STATEMENT_TIMEOUT ?? '30000', 10),
          application_name: 'alfa-backend-bun',
        },
      }),
})

export const pgClient = client
export const db = drizzle(client, { schema })

export type Database = typeof db
export type DatabaseOrTransaction = Database | Parameters<Parameters<Database['transaction']>[0]>[0]
