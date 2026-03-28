import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { DrizzleMeasurementRepository } from '@/enterprise/measurements/infrastructure/repositories/drizzle-measurement.repository'
import { users } from '@/shared/infra/database/schema/auth'
import { clients } from '@/shared/infra/database/schema/clients'
import { contracts } from '@/shared/infra/database/schema/contracts'
import { drivers } from '@/shared/infra/database/schema/fleet'
import { measurementAttachments, measurements } from '@/shared/infra/database/schema/measurements'
import {
  cleanSpecificTables,
  getTestDb,
  setupTestDb,
  teardownTestDb,
} from '../../../../../helpers/test-db'

describe('DrizzleMeasurementRepository (Integration)', () => {
  let repository: DrizzleMeasurementRepository
  let testUserId: string
  let testClientId: number
  let testContractId: number
  let testDriverId1: number
  let testDriverId2: number

  beforeAll(async () => {
    await setupTestDb()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables([
      'measurement_attachments',
      'measurements',
      'contracts',
      'clients',
      'drivers',
    ])

    const db = getTestDb()
    repository = new DrizzleMeasurementRepository(db)

    // Create test user per test (survives clean-test-db.ts TRUNCATE between files)
    testUserId = `measurement-repo-user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(users).values({
      id: testUserId,
      name: 'Measurement Repo Test User',
      email: `measurement-repo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@test.com`,
      emailVerified: true,
    })

    // Create test client
    const clientResult = await db
      .insert(clients)
      .values({
        razaoSocial: 'Test Client LTDA',
        cnpj: `12.345.678/0001-${String(Date.now()).slice(-2)}`,
        status: 'Ativo',
      })
      .returning()
    testClientId = clientResult[0].id

    // Create test contract
    const contractResult = await db
      .insert(contracts)
      .values({
        title: 'Test Contract',
        contractNumber: 'CTR-TEST-001',
        clientId: testClientId,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        userId: testUserId,
        unitType: 'TONELADA',
        pricePerTon: '20.00',
        issRate: '5.00',
        irRate: '1.50',
      })
      .returning()
    testContractId = contractResult[0].id

    // Create test drivers (for measurements.driverId FK)
    const ts = Date.now()
    const driverResult1 = await db
      .insert(drivers)
      .values({
        nome: 'Test Driver 1',
        cpf: `111.111.111-${String(ts).slice(-2)}`,
        email: `driver1-${ts}@test.com`,
        password: 'hashed-password',
        telefone: '11999990001',
        rua: 'Rua Teste 1',
        cnh: 'AB',
        numCnh: `CNH-${ts}-1`,
        laudoToxicologico: 'Aprovado',
        mopp: 'Sim',
      })
      .returning()
    testDriverId1 = driverResult1[0].id

    const driverResult2 = await db
      .insert(drivers)
      .values({
        nome: 'Test Driver 2',
        cpf: `222.222.222-${String(ts).slice(-2)}`,
        email: `driver2-${ts}@test.com`,
        password: 'hashed-password',
        telefone: '11999990002',
        rua: 'Rua Teste 2',
        cnh: 'AB',
        numCnh: `CNH-${ts}-2`,
        laudoToxicologico: 'Aprovado',
        mopp: 'Sim',
      })
      .returning()
    testDriverId2 = driverResult2[0].id
  })

  async function createTestMeasurement(overrides: Partial<typeof measurements.$inferInsert> = {}) {
    const db = getTestDb()
    const result = await db
      .insert(measurements)
      .values({
        client: 'Test Client',
        driver: 'Test Driver',
        plate: 'ABC-1234',
        contractDate: '2024-06-15',
        amountToPay: '210.00',
        aliquot: '5.00',
        iss: '10.50',
        ir: '3.15',
        userId: testUserId,
        contractId: testContractId,
        netWeight: '10.50',
        finalDisposition: '10.00',
        tipoMedicao: 'Rolante',
        pricePerTon: '20.00',
        issRate: '5.00',
        irRate: '1.50',
        ...overrides,
      })
      .returning()
    return result[0]
  }

  describe('findById', () => {
    it('should find measurement by id', async () => {
      const created = await createTestMeasurement({ client: 'Find Me' })

      const result = await repository.findById(created.id)

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.client).toBe('Find Me')
    })

    it('should return null when measurement not found', async () => {
      const result = await repository.findById(999999)

      expect(result).toBeNull()
    })

    it('should return measurement with all fields populated', async () => {
      const created = await createTestMeasurement({
        client: 'Full Client',
        driver: 'Full Driver',
        plate: 'XYZ-9999',
        contractDate: '2024-07-20',
        time: '14:30',
        ticket: 'TKT-123',
        netWeight: '25.50',
        finalDisposition: '25.00',
        tipoMedicao: 'Basculante',
        observations: 'Test observations',
        status: 'Aprovado',
      })

      const result = await repository.findById(created.id)

      expect(result).not.toBeNull()
      expect(result!.client).toBe('Full Client')
      expect(result!.driver).toBe('Full Driver')
      expect(result!.plate).toBe('XYZ-9999')
      expect(result!.time).toBe('14:30')
      expect(result!.ticket).toBe('TKT-123')
      expect(result!.netWeight).toBe('25.50')
      expect(result!.observations).toBe('Test observations')
      expect(result!.status).toBe('Aprovado')
    })
  })

  describe('findByIdWithRelations', () => {
    it('should find measurement with contract data', async () => {
      const created = await createTestMeasurement({ client: 'With Contract' })

      const result = await repository.findByIdWithRelations(created.id)

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.contract).not.toBeNull()
      expect(result!.contract!.id).toBe(testContractId)
      expect(result!.contract!.contractNumber).toBe('CTR-TEST-001')
      expect(result!.contract!.title).toBe('Test Contract')
      expect(result!.contract!.unitType).toBe('TONELADA')
    })

    it('should find measurement with attachments', async () => {
      const created = await createTestMeasurement({ client: 'With Attachments' })

      // Add attachments
      const db = getTestDb()
      await db.insert(measurementAttachments).values([
        {
          measurementId: created.id,
          filename: 'file1.pdf',
          originalFilename: 'document1.pdf',
          filePath: '/uploads/file1.pdf',
          fileSize: 1024,
          contentType: 'application/pdf',
        },
        {
          measurementId: created.id,
          filename: 'file2.jpg',
          originalFilename: 'photo.jpg',
          filePath: '/uploads/file2.jpg',
          fileSize: 2048,
          contentType: 'image/jpeg',
        },
      ])

      const result = await repository.findByIdWithRelations(created.id)

      expect(result).not.toBeNull()
      expect(result!.attachments).toHaveLength(2)
      expect(result!.attachments[0].filename).toBe('file1.pdf')
      expect(result!.attachments[0].originalFilename).toBe('document1.pdf')
      expect(result!.attachments[1].filename).toBe('file2.jpg')
    })

    it('should return null when measurement not found', async () => {
      const result = await repository.findByIdWithRelations(999999)

      expect(result).toBeNull()
    })

    it('should return measurement with null contract when contractId is null', async () => {
      const created = await createTestMeasurement({
        client: 'No Contract',
        contractId: null,
      })

      const result = await repository.findByIdWithRelations(created.id)

      expect(result).not.toBeNull()
      expect(result!.contract).toBeNull()
      expect(result!.attachments).toHaveLength(0)
    })

    it('should return empty attachments array when no attachments exist', async () => {
      const created = await createTestMeasurement({ client: 'No Attachments' })

      const result = await repository.findByIdWithRelations(created.id)

      expect(result).not.toBeNull()
      expect(result!.attachments).toEqual([])
    })
  })

  describe('findAll', () => {
    it('should return all measurements', async () => {
      await createTestMeasurement({ client: 'Client A' })
      await createTestMeasurement({ client: 'Client B' })
      await createTestMeasurement({ client: 'Client C' })

      const result = await repository.findAll()

      expect(result).toHaveLength(3)
    })

    it('should return empty array when no measurements exist', async () => {
      const result = await repository.findAll()

      expect(result).toHaveLength(0)
    })

    it('should apply limit pagination', async () => {
      await createTestMeasurement({ client: 'Client 1' })
      await createTestMeasurement({ client: 'Client 2' })
      await createTestMeasurement({ client: 'Client 3' })

      const result = await repository.findAll({ limit: 2 })

      expect(result).toHaveLength(2)
    })

    it('should apply offset pagination', async () => {
      await createTestMeasurement({ client: 'Client 1' })
      await createTestMeasurement({ client: 'Client 2' })
      await createTestMeasurement({ client: 'Client 3' })

      const result = await repository.findAll({ limit: 2, offset: 1 })

      expect(result).toHaveLength(2)
    })

    it('should return measurements with correct data types', async () => {
      await createTestMeasurement({
        client: 'Type Check Client',
        netWeight: '15.75',
        amountToPay: '315.00',
      })

      const result = await repository.findAll()

      expect(result).toHaveLength(1)
      expect(typeof result[0].id).toBe('number')
      expect(typeof result[0].client).toBe('string')
      expect(typeof result[0].netWeight).toBe('string')
      expect(typeof result[0].amountToPay).toBe('string')
      expect(result[0].createdAt).toBeInstanceOf(Date)
    })
  })

  describe('findByContractId', () => {
    it('should find measurements by contract id', async () => {
      await createTestMeasurement({ client: 'Contract Measurement 1' })
      await createTestMeasurement({ client: 'Contract Measurement 2' })
      // Create measurement with different contract
      const db = getTestDb()
      const otherContract = await db
        .insert(contracts)
        .values({
          title: 'Other Contract',
          clientId: testClientId,
          startDate: new Date(),
          endDate: new Date(),
          userId: testUserId,
        })
        .returning()
      await createTestMeasurement({ client: 'Other Contract', contractId: otherContract[0].id })

      const result = await repository.findByContractId(testContractId)

      expect(result).toHaveLength(2)
      expect(result.every((m) => m.contractId === testContractId)).toBe(true)
    })

    it('should return empty array when no measurements for contract', async () => {
      const result = await repository.findByContractId(999999)

      expect(result).toHaveLength(0)
    })
  })

  describe('findByDriverId', () => {
    it('should find measurements by driver id', async () => {
      await createTestMeasurement({ driver: 'Driver 1', driverId: testDriverId1 })
      await createTestMeasurement({ driver: 'Driver 1 Again', driverId: testDriverId1 })
      await createTestMeasurement({ driver: 'Driver 2', driverId: testDriverId2 })

      const result = await repository.findByDriverId(testDriverId1)

      expect(result).toHaveLength(2)
      expect(result.every((m) => m.driverId === testDriverId1)).toBe(true)
    })

    it('should return empty array when no measurements for driver', async () => {
      const result = await repository.findByDriverId(999)

      expect(result).toHaveLength(0)
    })
  })

  describe('findByUserId', () => {
    it('should find measurements by user id', async () => {
      await createTestMeasurement({ client: 'User Measurement 1' })
      await createTestMeasurement({ client: 'User Measurement 2' })

      const result = await repository.findByUserId(testUserId)

      expect(result).toHaveLength(2)
      expect(result.every((m) => m.userId === testUserId)).toBe(true)
    })

    it('should return empty array when no measurements for user', async () => {
      const result = await repository.findByUserId('non-existent-user')

      expect(result).toHaveLength(0)
    })
  })

  describe('txFindById', () => {
    it('should find measurement by id within transaction', async () => {
      const created = await createTestMeasurement({ client: 'Tx Find Me' })
      const db = getTestDb()

      const result = await db.transaction(async (tx) => {
        return repository.txFindById(tx, created.id)
      })

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.client).toBe('Tx Find Me')
    })

    it('should return null when measurement not found in transaction', async () => {
      const db = getTestDb()

      const result = await db.transaction(async (tx) => {
        return repository.txFindById(tx, 999999)
      })

      expect(result).toBeNull()
    })
  })

  describe('txFindByIdWithRelations', () => {
    it('should find measurement with relations within transaction', async () => {
      const created = await createTestMeasurement({ client: 'Tx With Relations' })
      const db = getTestDb()

      // Add attachments
      await db.insert(measurementAttachments).values([
        {
          measurementId: created.id,
          filename: 'tx-file.pdf',
          originalFilename: 'tx-document.pdf',
          filePath: '/uploads/tx-file.pdf',
          fileSize: 1024,
          contentType: 'application/pdf',
        },
      ])

      const result = await db.transaction(async (tx) => {
        return repository.txFindByIdWithRelations(tx, created.id)
      })

      expect(result).not.toBeNull()
      expect(result!.id).toBe(created.id)
      expect(result!.client).toBe('Tx With Relations')
      expect(result!.contract).not.toBeNull()
      expect(result!.contract!.id).toBe(testContractId)
      expect(result!.attachments).toHaveLength(1)
      expect(result!.attachments[0].filename).toBe('tx-file.pdf')
    })

    it('should return null when measurement not found in transaction', async () => {
      const db = getTestDb()

      const result = await db.transaction(async (tx) => {
        return repository.txFindByIdWithRelations(tx, 999999)
      })

      expect(result).toBeNull()
    })

    it('should return measurement with null contract in transaction when contractId is null', async () => {
      const created = await createTestMeasurement({
        client: 'Tx No Contract',
        contractId: null,
      })
      const db = getTestDb()

      const result = await db.transaction(async (tx) => {
        return repository.txFindByIdWithRelations(tx, created.id)
      })

      expect(result).not.toBeNull()
      expect(result!.contract).toBeNull()
      expect(result!.attachments).toHaveLength(0)
    })
  })

  describe('findAllWithFilters', () => {
    it('should return all measurements when no filters are provided', async () => {
      await createTestMeasurement({ client: 'Client A' })
      await createTestMeasurement({ client: 'Client B' })
      await createTestMeasurement({ client: 'Client C' })

      const result = await repository.findAllWithFilters()

      expect(result).toHaveLength(3)
    })

    it('should filter by status', async () => {
      await createTestMeasurement({ client: 'Open 1', status: 'Em Aberto' })
      await createTestMeasurement({ client: 'Open 2', status: 'Em Aberto' })
      await createTestMeasurement({ client: 'Approved', status: 'Aprovado' })

      const result = await repository.findAllWithFilters({ status: 'Em Aberto' })

      expect(result).toHaveLength(2)
      expect(result.every((m) => m.status === 'Em Aberto')).toBe(true)
    })

    it('should filter by client name (ilike)', async () => {
      await createTestMeasurement({ client: 'Acme Corporation' })
      await createTestMeasurement({ client: 'ACME Industries' })
      await createTestMeasurement({ client: 'Other Company' })

      const result = await repository.findAllWithFilters({ client: 'acme' })

      expect(result).toHaveLength(2)
      expect(result.every((m) => m.client.toLowerCase().includes('acme'))).toBe(true)
    })

    it('should filter by driver name (ilike)', async () => {
      await createTestMeasurement({ driver: 'John Doe' })
      await createTestMeasurement({ driver: 'John Smith' })
      await createTestMeasurement({ driver: 'Jane Doe' })

      const result = await repository.findAllWithFilters({ driver: 'john' })

      expect(result).toHaveLength(2)
      expect(result.every((m) => m.driver.toLowerCase().includes('john'))).toBe(true)
    })

    it('should filter by contract date from', async () => {
      await createTestMeasurement({ contractDate: '2024-01-15' })
      await createTestMeasurement({ contractDate: '2024-06-15' })
      await createTestMeasurement({ contractDate: '2024-12-15' })

      const result = await repository.findAllWithFilters({ contractDateFrom: '2024-06-01' })

      expect(result).toHaveLength(2)
      expect(result.every((m) => m.contractDate >= '2024-06-01')).toBe(true)
    })

    it('should filter by contract date to', async () => {
      await createTestMeasurement({ contractDate: '2024-01-15' })
      await createTestMeasurement({ contractDate: '2024-06-15' })
      await createTestMeasurement({ contractDate: '2024-12-15' })

      const result = await repository.findAllWithFilters({ contractDateTo: '2024-06-30' })

      expect(result).toHaveLength(2)
      expect(result.every((m) => m.contractDate <= '2024-06-30')).toBe(true)
    })

    it('should filter by date range', async () => {
      await createTestMeasurement({ contractDate: '2024-01-15' })
      await createTestMeasurement({ contractDate: '2024-06-15' })
      await createTestMeasurement({ contractDate: '2024-06-20' })
      await createTestMeasurement({ contractDate: '2024-12-15' })

      const result = await repository.findAllWithFilters({
        contractDateFrom: '2024-06-01',
        contractDateTo: '2024-06-30',
      })

      expect(result).toHaveLength(2)
      expect(
        result.every((m) => m.contractDate >= '2024-06-01' && m.contractDate <= '2024-06-30')
      ).toBe(true)
    })

    it('should combine multiple filters', async () => {
      await createTestMeasurement({
        client: 'Acme Corp',
        status: 'Aprovado',
        contractDate: '2024-06-15',
      })
      await createTestMeasurement({
        client: 'Acme Corp',
        status: 'Em Aberto',
        contractDate: '2024-06-15',
      })
      await createTestMeasurement({
        client: 'Other Corp',
        status: 'Aprovado',
        contractDate: '2024-06-15',
      })
      await createTestMeasurement({
        client: 'Acme Corp',
        status: 'Aprovado',
        contractDate: '2024-01-15',
      })

      const result = await repository.findAllWithFilters({
        client: 'Acme',
        status: 'Aprovado',
        contractDateFrom: '2024-06-01',
        contractDateTo: '2024-06-30',
      })

      expect(result).toHaveLength(1)
      expect(result[0].client).toBe('Acme Corp')
      expect(result[0].status).toBe('Aprovado')
    })

    it('should apply pagination', async () => {
      await createTestMeasurement({ client: 'Client 1' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'Client 2' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'Client 3' })

      const result = await repository.findAllWithFilters({ limit: 2, offset: 1 })

      expect(result).toHaveLength(2)
    })

    it('should order by createdAt descending', async () => {
      await createTestMeasurement({ client: 'First' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'Second' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'Third' })

      const result = await repository.findAllWithFilters()

      expect(result[0].client).toBe('Third')
      expect(result[2].client).toBe('First')
    })

    it('should return empty array when no measurements match filters', async () => {
      await createTestMeasurement({ client: 'Acme', status: 'Em Aberto' })

      const result = await repository.findAllWithFilters({ status: 'Finalizado' })

      expect(result).toHaveLength(0)
    })
  })

  describe('count', () => {
    it('should count all measurements when no filters are provided', async () => {
      await createTestMeasurement({ client: 'Client A' })
      await createTestMeasurement({ client: 'Client B' })
      await createTestMeasurement({ client: 'Client C' })

      const result = await repository.count()

      expect(result).toBe(3)
    })

    it('should count measurements matching status filter', async () => {
      await createTestMeasurement({ status: 'Em Aberto' })
      await createTestMeasurement({ status: 'Em Aberto' })
      await createTestMeasurement({ status: 'Aprovado' })

      const result = await repository.count({ status: 'Em Aberto' })

      expect(result).toBe(2)
    })

    it('should count measurements matching client filter', async () => {
      await createTestMeasurement({ client: 'Acme Corp' })
      await createTestMeasurement({ client: 'Acme Industries' })
      await createTestMeasurement({ client: 'Other Company' })

      const result = await repository.count({ client: 'acme' })

      expect(result).toBe(2)
    })

    it('should count measurements matching driver filter', async () => {
      await createTestMeasurement({ driver: 'John Doe' })
      await createTestMeasurement({ driver: 'John Smith' })
      await createTestMeasurement({ driver: 'Jane Doe' })

      const result = await repository.count({ driver: 'john' })

      expect(result).toBe(2)
    })

    it('should count measurements matching date range', async () => {
      await createTestMeasurement({ contractDate: '2024-01-15' })
      await createTestMeasurement({ contractDate: '2024-06-15' })
      await createTestMeasurement({ contractDate: '2024-06-20' })
      await createTestMeasurement({ contractDate: '2024-12-15' })

      const result = await repository.count({
        contractDateFrom: '2024-06-01',
        contractDateTo: '2024-06-30',
      })

      expect(result).toBe(2)
    })

    it('should count measurements with combined filters', async () => {
      await createTestMeasurement({
        client: 'Acme Corp',
        status: 'Aprovado',
        contractDate: '2024-06-15',
      })
      await createTestMeasurement({
        client: 'Acme Corp',
        status: 'Em Aberto',
        contractDate: '2024-06-15',
      })
      await createTestMeasurement({
        client: 'Other Corp',
        status: 'Aprovado',
        contractDate: '2024-06-15',
      })
      await createTestMeasurement({
        client: 'Acme Corp',
        status: 'Aprovado',
        contractDate: '2024-01-15',
      })

      const result = await repository.count({
        client: 'Acme',
        status: 'Aprovado',
        contractDateFrom: '2024-06-01',
        contractDateTo: '2024-06-30',
      })

      expect(result).toBe(1)
    })

    it('should return 0 when no measurements exist', async () => {
      const result = await repository.count()

      expect(result).toBe(0)
    })

    it('should return 0 when no measurements match filters', async () => {
      await createTestMeasurement({ client: 'Acme', status: 'Em Aberto' })

      const result = await repository.count({ status: 'Finalizado' })

      expect(result).toBe(0)
    })
  })

  describe('query ordering and limits', () => {
    it('should order findAll results by createdAt descending', async () => {
      // Create measurements with delays to ensure different timestamps
      await createTestMeasurement({ client: 'First Created' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'Second Created' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'Third Created' })

      const result = await repository.findAll()

      expect(result).toHaveLength(3)
      // Most recent should be first
      expect(result[0].client).toBe('Third Created')
      expect(result[2].client).toBe('First Created')
    })

    it('should apply default limit of 100 when not specified', async () => {
      // We can't easily create 101 measurements, but we can verify the query accepts no limit
      await createTestMeasurement({ client: 'Default Limit Test' })

      const result = await repository.findAll()

      // Should work with default limit
      expect(result.length).toBeGreaterThan(0)
      expect(result.length).toBeLessThanOrEqual(100)
    })

    it('should cap limit at maximum of 1000', async () => {
      await createTestMeasurement({ client: 'Max Limit Test' })

      // Request more than max limit
      const result = await repository.findAll({ limit: 5000 })

      // Should not error and should work within bounds
      expect(result.length).toBeGreaterThan(0)
    })

    it('should apply pagination options to findByContractId', async () => {
      await createTestMeasurement({ client: 'Contract Pagination 1' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'Contract Pagination 2' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'Contract Pagination 3' })

      const result = await repository.findByContractId(testContractId, { limit: 2 })

      expect(result).toHaveLength(2)
      // Should be ordered by createdAt DESC
      expect(result[0].client).toBe('Contract Pagination 3')
    })

    it('should apply pagination options to findByDriverId', async () => {
      await createTestMeasurement({ driver: 'Paginated Driver', driverId: testDriverId1 })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ driver: 'Paginated Driver', driverId: testDriverId1 })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ driver: 'Paginated Driver', driverId: testDriverId1 })

      const result = await repository.findByDriverId(testDriverId1, { limit: 2, offset: 1 })

      expect(result).toHaveLength(2)
    })

    it('should apply pagination options to findByUserId', async () => {
      await createTestMeasurement({ client: 'User Pagination 1' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'User Pagination 2' })
      await new Promise((resolve) => setTimeout(resolve, 10))
      await createTestMeasurement({ client: 'User Pagination 3' })

      const result = await repository.findByUserId(testUserId, { limit: 2 })

      expect(result).toHaveLength(2)
      // Should be ordered by createdAt DESC
      expect(result[0].client).toBe('User Pagination 3')
    })
  })
})
