/**
 * Test Fixtures
 *
 * Reusable seed data for integration and E2E tests.
 * Creates data directly in the database (bypasses application layer).
 *
 * Usage:
 *   const db = await setupTestDb()
 *   const fixtures = createFixtures(db)
 *   const client = await fixtures.createClient()
 *   const contract = await fixtures.createContract({ clientId: client.id })
 */

import {
  accounts,
  clients,
  contracts,
  drivers,
  incidents,
  operations,
  vehicles,
} from '@/shared/infra/database/schema'
import type { TestDatabase } from './test-db'

// ---------------------------------------------------------------------------
// Counter for unique data generation
// ---------------------------------------------------------------------------
let fixtureCounter = 0

export function resetFixtureCounter(): void {
  fixtureCounter = 0
}

// ---------------------------------------------------------------------------
// Fixture factory
// ---------------------------------------------------------------------------
export function createFixtures(db: TestDatabase) {
  return {
    /**
     * Create a client in the database.
     */
    async createClient(overrides: Partial<typeof clients.$inferInsert> = {}) {
      fixtureCounter++
      const [result] = await db
        .insert(clients)
        .values({
          razaoSocial: overrides.razaoSocial ?? `Test Client ${fixtureCounter}`,
          cnpj: overrides.cnpj ?? `${String(fixtureCounter).padStart(14, '0')}`,
          email: overrides.email ?? `client${fixtureCounter}@test.com`,
          telefone: overrides.telefone ?? '11999999999',
          status: overrides.status ?? 'Ativo',
          ...overrides,
        })
        .returning()

      return result!
    },

    /**
     * Create a contract in the database.
     * Requires a clientId (create a client first).
     */
    async createContract(overrides: Partial<typeof contracts.$inferInsert> & { clientId: number }) {
      fixtureCounter++
      const now = new Date()
      const oneYearFromNow = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())

      const [result] = await db
        .insert(contracts)
        .values({
          contractNumber:
            overrides.contractNumber ?? `CT-${String(fixtureCounter).padStart(5, '0')}`,
          clientId: overrides.clientId,
          totalQuantity: overrides.totalQuantity ?? '1000',
          consumedQuantity: overrides.consumedQuantity ?? '0',
          startDate: overrides.startDate ?? now,
          endDate: overrides.endDate ?? oneYearFromNow,
          status: overrides.status ?? 'Ativo',
          ...overrides,
        })
        .returning()

      return result!
    },

    /**
     * Create a driver in the database.
     */
    async createDriver(overrides: Partial<typeof drivers.$inferInsert> = {}) {
      fixtureCounter++
      const [result] = await db
        .insert(drivers)
        .values({
          name: overrides.name ?? `Test Driver ${fixtureCounter}`,
          cpf: overrides.cpf ?? `${String(fixtureCounter).padStart(11, '0')}`,
          email: overrides.email ?? `driver${fixtureCounter}@test.com`,
          phone: overrides.phone ?? '11999999999',
          status: overrides.status ?? 'Ativo',
          ...overrides,
        })
        .returning()

      return result!
    },

    /**
     * Create a vehicle in the database.
     */
    async createVehicle(overrides: Partial<typeof vehicles.$inferInsert> = {}) {
      fixtureCounter++
      const [result] = await db
        .insert(vehicles)
        .values({
          plate: overrides.plate ?? `TST${String(fixtureCounter).padStart(4, '0')}`,
          brand: overrides.brand ?? 'Test Brand',
          model: overrides.model ?? 'Test Model',
          year: overrides.year ?? 2024,
          status: overrides.status ?? 'Ativo',
          ...overrides,
        })
        .returning()

      return result!
    },

    /**
     * Create an incident in the database.
     */
    async createIncident(overrides: Partial<typeof incidents.$inferInsert> = {}) {
      fixtureCounter++
      const [result] = await db
        .insert(incidents)
        .values({
          title: overrides.title ?? `Test Incident ${fixtureCounter}`,
          description: overrides.description ?? `Description for incident ${fixtureCounter}`,
          status: overrides.status ?? 'Pendente',
          ...overrides,
        })
        .returning()

      return result!
    },

    /**
     * Create a finance account in the database.
     */
    async createAccount(overrides: Partial<typeof accounts.$inferInsert> = {}) {
      fixtureCounter++
      const [result] = await db
        .insert(accounts)
        .values({
          description: overrides.description ?? `Test Account ${fixtureCounter}`,
          type: overrides.type ?? 'payable',
          status: overrides.status ?? 'pending',
          value: overrides.value ?? '100.00',
          ...overrides,
        })
        .returning()

      return result!
    },
  }
}
