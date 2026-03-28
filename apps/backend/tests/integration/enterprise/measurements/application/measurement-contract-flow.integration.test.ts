/**
 * Integration tests for the Measurement <-> Contract flow.
 *
 * Tests the full cycle: create/update/delete measurements and verify that
 * contract consumed_quantity and progressPercentage are correctly recalculated
 * via ContractQuantityService.
 *
 * Uses real DB (use cases + repositories + services), no HTTP layer.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { eq, sql } from 'drizzle-orm'

import { DrizzleContractRepository } from '@/enterprise/contracts/infrastructure/repositories/drizzle-contract.repository'
import { DrizzleContractQuantityService } from '@/enterprise/contracts/infrastructure/services/drizzle-contract-quantity.service'
import { CreateMeasurementUseCase } from '@/enterprise/measurements/application/use-cases/create-measurement.use-case'
import type { CreateMeasurementInput } from '@/enterprise/measurements/application/use-cases/create-measurement.use-case'
import { DeleteMeasurementUseCase } from '@/enterprise/measurements/application/use-cases/delete-measurement.use-case'
import { UpdateMeasurementUseCase } from '@/enterprise/measurements/application/use-cases/update-measurement.use-case'
import { DrizzleMeasurementRepository } from '@/enterprise/measurements/infrastructure/repositories/drizzle-measurement.repository'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
import { contracts } from '@/shared/infra/database/schema/contracts'
import { measurements } from '@/shared/infra/database/schema/measurements'
import { clients } from '@/shared/infra/database/schema/clients'
import { users } from '@/shared/infra/database/schema/auth'
import { InMemoryEventBus } from '@/shared/infra/events/in-memory-event-bus'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../helpers/test-db'

// ============================================
// HELPERS
// ============================================

const TABLES_TO_CLEAN = [
  'measurement_attachments',
  'measurements',
  'contract_attachments',
  'contracts',
  'clients',
  'sessions',
  'auth_accounts',
  'users',
]

async function getContractFromDb(contractId: number) {
  const db = getTestDb()
  const result = await db
    .select()
    .from(contracts)
    .where(eq(contracts.id, contractId))
    .limit(1)
  return result[0]
}

async function getMeasurementSumForContract(contractId: number): Promise<string> {
  const db = getTestDb()
  const result = await db
    .select({
      total: sql<string>`COALESCE(SUM(${measurements.netWeight}), 0)::numeric`,
    })
    .from(measurements)
    .where(eq(measurements.contractId, contractId))
  return result[0]?.total ?? '0'
}

async function assertDbConsistency(contractId: number) {
  const contract = await getContractFromDb(contractId)
  const dbSum = await getMeasurementSumForContract(contractId)

  const consumedNum = parseFloat(contract.consumedQuantity ?? '0')
  const sumNum = parseFloat(dbSum)

  expect(consumedNum).toBeCloseTo(sumNum, 2)
}

function createMeasurementInput(
  overrides: Partial<CreateMeasurementInput> & {
    contractId: number
    userId: string
  }
): CreateMeasurementInput {
  return {
    client: 'Test Client LTDA',
    driver: 'Test Driver',
    plate: 'ABC-1234',
    contractDate: '2024-06-15',
    netWeight: '100.00',
    ...overrides,
  }
}

// ============================================
// TEST SUITE
// ============================================

describe('Measurement <-> Contract Integration Flow', () => {
  let createUseCase: CreateMeasurementUseCase
  let updateUseCase: UpdateMeasurementUseCase
  let deleteUseCase: DeleteMeasurementUseCase

  let testUserId: string
  let testClientId: number
  let testContractId: number

  beforeAll(async () => {
    await setupTestDb()
  })

  afterAll(async () => {
    await cleanSpecificTables(TABLES_TO_CLEAN)
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables(TABLES_TO_CLEAN)

    const db = getTestDb()

    // Wire dependencies
    const measurementRepo = new DrizzleMeasurementRepository(db)
    const contractRepo = new DrizzleContractRepository(db)
    const contractQuantityService = new DrizzleContractQuantityService(db)
    const uow = new DrizzleUnitOfWork(db)
    const eventBus = new InMemoryEventBus()

    createUseCase = new CreateMeasurementUseCase(
      measurementRepo,
      contractRepo,
      contractQuantityService,
      uow,
      eventBus
    )
    updateUseCase = new UpdateMeasurementUseCase(
      measurementRepo,
      contractRepo,
      contractQuantityService,
      uow,
      eventBus
    )
    deleteUseCase = new DeleteMeasurementUseCase(
      measurementRepo,
      contractQuantityService,
      uow,
      eventBus
    )

    // Seed: user
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    testUserId = `flow-user-${uniqueSuffix}`
    await db.insert(users).values({
      id: testUserId,
      name: 'Flow Test User',
      email: `flow-${uniqueSuffix}@test.com`,
      emailVerified: true,
    })

    // Seed: client
    const [client] = await db
      .insert(clients)
      .values({
        razaoSocial: 'Test Client LTDA',
        cnpj: `99.999.999/0001-${String(Date.now()).slice(-2)}`,
        status: 'Ativo',
      })
      .returning()
    testClientId = client.id

    // Seed: contract TONELADA (totalQuantity=1000, pricePerTon=100, iss=5%, ir=1.5%)
    const [contract] = await db
      .insert(contracts)
      .values({
        title: 'Test Contract Flow',
        contractNumber: `CTR-FLOW-${uniqueSuffix}`,
        clientId: testClientId,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: testUserId,
        unitType: 'TONELADA',
        pricePerTon: '100.00',
        totalQuantity: '1000.00',
        consumedQuantity: '0',
        progressPercentage: 0,
        issRate: '5.00',
        irRate: '1.50',
        status: 'Ativo',
      })
      .returning()
    testContractId = contract.id
  })

  // ------------------------------------------
  // 1. Create measurement with correct financial calculations
  // ------------------------------------------
  it('should create measurement with correct financial calculations', async () => {
    const input = createMeasurementInput({
      contractId: testContractId,
      userId: testUserId,
      netWeight: '5.50',
    })

    const measurement = await createUseCase.execute(input)

    // Financial calculations: 5.50 x 100 = 550
    expect(measurement.amountToPay).toBe('550.00')
    expect(measurement.iss).toBe('27.50') // 550 x 5%
    expect(measurement.ir).toBe('8.25') // 550 x 1.5%
    expect(measurement.pricePerTon).toBe('100.00')
    expect(measurement.issRate).toBe('5.00')
    expect(measurement.irRate).toBe('1.50')

    // Contract updated
    const contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('5.50')
    expect(contract.progressPercentage).toBe(1) // round(5.5/1000 * 100) = 1

    await assertDbConsistency(testContractId)
  })

  // ------------------------------------------
  // 2. Multiple measurements with cumulative progress
  // ------------------------------------------
  it('should accumulate consumed quantity across multiple measurements', async () => {
    // 1st: 200t
    await createUseCase.execute(
      createMeasurementInput({
        contractId: testContractId,
        userId: testUserId,
        netWeight: '200.00',
      })
    )
    let contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('200.00')
    expect(contract.progressPercentage).toBe(20)
    await assertDbConsistency(testContractId)

    // 2nd: 300t -> cumulative 500t
    await createUseCase.execute(
      createMeasurementInput({
        contractId: testContractId,
        userId: testUserId,
        netWeight: '300.00',
        ticket: 'T-002',
      })
    )
    contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('500.00')
    expect(contract.progressPercentage).toBe(50)
    await assertDbConsistency(testContractId)

    // 3rd: 150t -> cumulative 650t
    await createUseCase.execute(
      createMeasurementInput({
        contractId: testContractId,
        userId: testUserId,
        netWeight: '150.00',
        ticket: 'T-003',
      })
    )
    contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('650.00')
    expect(contract.progressPercentage).toBe(65)
    await assertDbConsistency(testContractId)
  })

  // ------------------------------------------
  // 3. Edit weight recalculates contract
  // ------------------------------------------
  it('should recalculate contract when measurement weight is edited', async () => {
    // Create with 100t
    const measurement = await createUseCase.execute(
      createMeasurementInput({
        contractId: testContractId,
        userId: testUserId,
        netWeight: '100.00',
      })
    )

    let contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('100.00')
    expect(contract.progressPercentage).toBe(10)

    // Edit to 250t
    const updated = await updateUseCase.execute({
      measurementId: measurement.id,
      userId: testUserId,
      data: { netWeight: '250.00' },
    })

    expect(updated.amountToPay).toBe('25000.00') // 250 x 100
    expect(updated.iss).toBe('1250.00') // 25000 x 5%
    expect(updated.ir).toBe('375.00') // 25000 x 1.5%

    contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('250.00')
    expect(contract.progressPercentage).toBe(25)
    await assertDbConsistency(testContractId)
  })

  // ------------------------------------------
  // 4. Delete measurement reverts contract
  // ------------------------------------------
  it('should revert contract consumed quantity when measurement is deleted', async () => {
    // Create with 300t
    const measurement = await createUseCase.execute(
      createMeasurementInput({
        contractId: testContractId,
        userId: testUserId,
        netWeight: '300.00',
      })
    )

    let contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('300.00')
    expect(contract.progressPercentage).toBe(30)

    // Delete
    await deleteUseCase.execute({
      measurementId: measurement.id,
      userId: testUserId,
    })

    contract = await getContractFromDb(testContractId)
    expect(parseFloat(contract.consumedQuantity ?? '0')).toBe(0)
    expect(contract.progressPercentage).toBe(0)
    await assertDbConsistency(testContractId)
  })

  // ------------------------------------------
  // 5. Full cycle: create -> edit -> delete
  // ------------------------------------------
  it('should handle full lifecycle: create -> edit -> delete', async () => {
    // Create 100t
    const measurement = await createUseCase.execute(
      createMeasurementInput({
        contractId: testContractId,
        userId: testUserId,
        netWeight: '100.00',
      })
    )
    let contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('100.00')
    expect(contract.progressPercentage).toBe(10)
    await assertDbConsistency(testContractId)

    // Edit to 200t
    await updateUseCase.execute({
      measurementId: measurement.id,
      userId: testUserId,
      data: { netWeight: '200.00' },
    })
    contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('200.00')
    expect(contract.progressPercentage).toBe(20)
    await assertDbConsistency(testContractId)

    // Delete
    await deleteUseCase.execute({
      measurementId: measurement.id,
      userId: testUserId,
    })
    contract = await getContractFromDb(testContractId)
    expect(parseFloat(contract.consumedQuantity ?? '0')).toBe(0)
    expect(contract.progressPercentage).toBe(0)
    await assertDbConsistency(testContractId)
  })

  // ------------------------------------------
  // 6. DB consistency: SUM always equals consumed_quantity
  // ------------------------------------------
  it('should maintain DB consistency through mixed operations', async () => {
    // Create 5 measurements with varied weights
    const weights = ['100.00', '200.50', '150.25', '300.00', '75.75']
    const measurementIds: number[] = []

    for (const weight of weights) {
      const m = await createUseCase.execute(
        createMeasurementInput({
          contractId: testContractId,
          userId: testUserId,
          netWeight: weight,
          ticket: `T-${weight}`,
        })
      )
      measurementIds.push(m.id)
      await assertDbConsistency(testContractId)
    }

    // After all 5: 100 + 200.50 + 150.25 + 300 + 75.75 = 826.50
    let contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('826.50')

    // Edit measurement[1] from 200.50 to 400.00
    await updateUseCase.execute({
      measurementId: measurementIds[1],
      userId: testUserId,
      data: { netWeight: '400.00' },
    })
    await assertDbConsistency(testContractId)

    // Edit measurement[3] from 300.00 to 50.00
    await updateUseCase.execute({
      measurementId: measurementIds[3],
      userId: testUserId,
      data: { netWeight: '50.00' },
    })
    await assertDbConsistency(testContractId)

    // Delete measurement[2] (was 150.25)
    await deleteUseCase.execute({
      measurementId: measurementIds[2],
      userId: testUserId,
    })
    await assertDbConsistency(testContractId)

    // Final: 100 + 400 + 50 + 75.75 = 625.75
    contract = await getContractFromDb(testContractId)
    expect(contract.consumedQuantity).toBe('625.75')
    expect(contract.progressPercentage).toBe(63) // round(625.75/1000 * 100)
  })

  // ------------------------------------------
  // 7. Progress percentage with real-world values
  // ------------------------------------------
  it('should calculate progress correctly with real-world contract values', async () => {
    const db = getTestDb()

    // Create a contract with real-world values (totalQuantity=1818.68, pricePerTon=119.92)
    const uniqueSuffix = `${Date.now()}-real`
    const [realContract] = await db
      .insert(contracts)
      .values({
        title: 'Real World Contract',
        contractNumber: `CTR-REAL-${uniqueSuffix}`,
        clientId: testClientId,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: testUserId,
        unitType: 'TONELADA',
        pricePerTon: '119.92',
        totalQuantity: '1818.68',
        consumedQuantity: '0',
        progressPercentage: 0,
        issRate: '5.00',
        irRate: '1.50',
        status: 'Ativo',
      })
      .returning()

    // 500t measurement
    const m1 = await createUseCase.execute(
      createMeasurementInput({
        contractId: realContract.id,
        userId: testUserId,
        netWeight: '500.00',
      })
    )

    // Financial: 500 x 119.92 = 59960
    expect(m1.amountToPay).toBe('59960.00')
    expect(m1.iss).toBe('2998.00') // 59960 x 5%
    expect(m1.ir).toBe('899.40') // 59960 x 1.5%

    let contract = await getContractFromDb(realContract.id)
    expect(contract.consumedQuantity).toBe('500.00')
    // round(500/1818.68 * 100) = round(27.49) = 27
    expect(contract.progressPercentage).toBe(27)
    await assertDbConsistency(realContract.id)

    // Add 400t more -> 900t total
    await createUseCase.execute(
      createMeasurementInput({
        contractId: realContract.id,
        userId: testUserId,
        netWeight: '400.00',
        ticket: 'T-REAL-002',
      })
    )

    contract = await getContractFromDb(realContract.id)
    expect(contract.consumedQuantity).toBe('900.00')
    // round(900/1818.68 * 100) = round(49.49) = 49
    expect(contract.progressPercentage).toBe(49)
    await assertDbConsistency(realContract.id)
  })
})
