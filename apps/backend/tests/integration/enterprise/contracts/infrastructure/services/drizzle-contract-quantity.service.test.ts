import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { eq } from 'drizzle-orm'
import { ContractNotFoundError } from '@/enterprise/contracts/domain/errors/contract.errors'
import { DrizzleContractQuantityService } from '@/enterprise/contracts/infrastructure/services/drizzle-contract-quantity.service'
import { users } from '@/shared/infra/database/schema/auth'
import { clients } from '@/shared/infra/database/schema/clients'
import { contracts } from '@/shared/infra/database/schema/contracts'
import { measurements } from '@/shared/infra/database/schema/measurements'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleContractQuantityService (Integration)', () => {
  let service: DrizzleContractQuantityService
  let testUserId: string
  let testClientId: number

  beforeAll(async () => {
    await setupTestDb()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(['measurements', 'contracts', 'clients'])

    const db = getTestDb()
    service = new DrizzleContractQuantityService(db)

    // Create test user per test (survives clean-test-db.ts TRUNCATE between files)
    testUserId = `quantity-svc-user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(users).values({
      id: testUserId,
      name: 'Quantity Service Test User',
      email: `quantity-svc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@test.com`,
      emailVerified: true,
    })

    // Create test client (per test since clients table is cleaned)
    const clientResult = await db
      .insert(clients)
      .values({
        razaoSocial: 'Test Client LTDA',
        cnpj: `12.345.678/0001-${String(Date.now()).slice(-2)}`,
        status: 'Ativo',
      })
      .returning()
    testClientId = clientResult[0].id
  })

  async function createTestContract(overrides: { totalQuantity?: string } = {}) {
    const db = getTestDb()
    const result = await db
      .insert(contracts)
      .values({
        title: 'Test Contract',
        clientId: testClientId,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: testUserId,
        status: 'Ativo',
        totalQuantity: overrides.totalQuantity ?? '1000.00',
        consumedQuantity: '0.00',
        progressPercentage: 0,
      })
      .returning()
    return result[0]
  }

  async function createTestMeasurement(
    contractId: number,
    netWeight: string,
    overrides: Partial<{
      client: string
      contractDate: string
      amountToPay: string
      aliquot: string
      iss: string
      ir: string
      driver: string
      plate: string
    }> = {}
  ) {
    const db = getTestDb()
    const result = await db
      .insert(measurements)
      .values({
        client: overrides.client ?? 'Test Client',
        contractDate: overrides.contractDate ?? '2024-06-15',
        netWeight,
        amountToPay: overrides.amountToPay ?? '0.00',
        aliquot: overrides.aliquot ?? '5.00',
        iss: overrides.iss ?? '0.00',
        ir: overrides.ir ?? '0.00',
        driver: overrides.driver ?? 'Test Driver',
        plate: overrides.plate ?? 'ABC-1234',
        contractId,
        userId: testUserId,
        status: 'Em Aberto',
      })
      .returning()
    return result[0]
  }

  async function getContractFromDb(contractId: number) {
    const db = getTestDb()
    const result = await db.select().from(contracts).where(eq(contracts.id, contractId)).limit(1)
    return result[0]
  }

  describe('recalculate', () => {
    it('should calculate consumed quantity from measurements', async () => {
      const contract = await createTestContract({ totalQuantity: '1000.00' })

      // Create measurements
      await createTestMeasurement(contract.id, '100.00')
      await createTestMeasurement(contract.id, '150.00')
      await createTestMeasurement(contract.id, '50.00')

      // Recalculate
      await service.recalculate(contract.id)

      // Check updated contract
      const updated = await getContractFromDb(contract.id)
      expect(updated.consumedQuantity).toBe('300.00')
      expect(updated.progressPercentage).toBe(30) // 300 / 1000 = 30%
    })

    it('should set consumed to zero when no measurements exist', async () => {
      const contract = await createTestContract({ totalQuantity: '1000.00' })

      await service.recalculate(contract.id)

      const updated = await getContractFromDb(contract.id)
      expect(updated.consumedQuantity).toBe('0.00') // PostgreSQL numeric returns with scale
      expect(updated.progressPercentage).toBe(0)
    })

    it('should calculate 100% progress when consumed equals total', async () => {
      const contract = await createTestContract({ totalQuantity: '500.00' })

      await createTestMeasurement(contract.id, '500.00')

      await service.recalculate(contract.id)

      const updated = await getContractFromDb(contract.id)
      expect(updated.consumedQuantity).toBe('500.00')
      expect(updated.progressPercentage).toBe(100)
    })

    it('should cap progress at 100% when consumed exceeds total', async () => {
      const contract = await createTestContract({ totalQuantity: '100.00' })

      await createTestMeasurement(contract.id, '150.00') // Exceeds total

      await service.recalculate(contract.id)

      const updated = await getContractFromDb(contract.id)
      expect(updated.consumedQuantity).toBe('150.00')
      expect(updated.progressPercentage).toBe(100) // Capped at 100
    })

    it('should set progress to 0 when total quantity is null', async () => {
      const db = getTestDb()
      // Create contract with null totalQuantity
      const contractResult = await db
        .insert(contracts)
        .values({
          title: 'Contract Without Total',
          clientId: testClientId,
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-12-31'),
          userId: testUserId,
          status: 'Ativo',
          totalQuantity: null,
          consumedQuantity: '0.00',
          progressPercentage: 0,
        })
        .returning()
      const contract = contractResult[0]

      await createTestMeasurement(contract.id, '100.00')

      await service.recalculate(contract.id)

      const updated = await getContractFromDb(contract.id)
      expect(updated.consumedQuantity).toBe('100.00')
      expect(updated.progressPercentage).toBe(0) // Cannot calculate percentage without total
    })

    it('should throw ContractNotFoundError when contract does not exist', async () => {
      // Should throw error to signal data inconsistency
      await expect(service.recalculate(999999)).rejects.toBeInstanceOf(ContractNotFoundError)
    })

    it('should round progress percentage to integer', async () => {
      const contract = await createTestContract({ totalQuantity: '1000.00' })

      // 333 / 1000 = 33.3% → should round to 33
      await createTestMeasurement(contract.id, '333.00')

      await service.recalculate(contract.id)

      const updated = await getContractFromDb(contract.id)
      expect(updated.progressPercentage).toBe(33)
    })

    it('should handle decimal values correctly', async () => {
      const contract = await createTestContract({ totalQuantity: '100.00' })

      await createTestMeasurement(contract.id, '25.50')
      await createTestMeasurement(contract.id, '12.75')

      await service.recalculate(contract.id)

      const updated = await getContractFromDb(contract.id)
      expect(updated.consumedQuantity).toBe('38.25')
      expect(updated.progressPercentage).toBe(38) // 38.25%
    })

    it('should only sum measurements for the specified contract', async () => {
      const contract1 = await createTestContract({ totalQuantity: '1000.00' })
      const contract2 = await createTestContract({ totalQuantity: '1000.00' })

      await createTestMeasurement(contract1.id, '100.00')
      await createTestMeasurement(contract1.id, '200.00')
      await createTestMeasurement(contract2.id, '500.00') // Different contract

      await service.recalculate(contract1.id)

      const updated1 = await getContractFromDb(contract1.id)
      const updated2 = await getContractFromDb(contract2.id)

      expect(updated1.consumedQuantity).toBe('300.00')
      expect(updated2.consumedQuantity).toBe('0.00') // Not recalculated
    })

    it('should handle measurements with null netWeight', async () => {
      const contract = await createTestContract({ totalQuantity: '1000.00' })
      const db = getTestDb()

      // Create measurement with null netWeight
      await db.insert(measurements).values({
        client: 'Test Client',
        contractDate: '2024-06-15',
        netWeight: null, // Null weight
        amountToPay: '0.00',
        aliquot: '5.00',
        iss: '0.00',
        ir: '0.00',
        driver: 'Test Driver',
        plate: 'ABC-1234',
        contractId: contract.id,
        userId: testUserId,
        status: 'Em Aberto',
      })

      // Create measurement with actual weight
      await createTestMeasurement(contract.id, '100.00')

      await service.recalculate(contract.id)

      const updated = await getContractFromDb(contract.id)
      // Should only count the 100.00 measurement, null is treated as 0
      expect(updated.consumedQuantity).toBe('100.00')
    })
  })
})
