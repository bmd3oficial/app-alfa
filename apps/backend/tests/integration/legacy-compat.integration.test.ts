/**
 * Integration tests for the Legacy Compatibility Controller.
 *
 * Tests the mobile app (Expo/React Native) backward-compatible endpoints:
 *   POST /login/driver-token
 *   GET  /drivers/me
 *   GET  /medicoes/por-motorista/:driver_id
 *   PUT  /medicoes/editar/:id
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearDriverSessions } from '@/auth/infra/driver-session.store'
import { users } from '@/shared/infra/database/schema/auth'
import { drivers } from '@/shared/infra/database/schema/fleet'
import { measurements } from '@/shared/infra/database/schema/measurements'
import { createTestApp, testGet, testRequest } from '../helpers/test-app'
import { cleanSpecificTables, getTestDb, setupTestDb, teardownTestDb } from '../helpers/test-db'

const TABLES_TO_CLEAN = [
  'measurement_attachments',
  'measurements',
  'drivers',
  'sessions',
  'auth_accounts',
  'user_permission_groups',
  'permission_group_permissions',
  'permission_groups',
  'permissions',
  'users',
]

let app: Elysia
let db: ReturnType<typeof getTestDb>
let testDriverId: number
let testUserId: string
const driverPassword = 'TestDriver123!'

async function seedTestData() {
  // Create a user (needed for measurements.userId FK)
  testUserId = crypto.randomUUID()
  await db.insert(users).values({
    id: testUserId,
    name: 'Test Measurement User',
    email: `measurement-user-${Date.now()}@example.com`,
    emailVerified: true,
    status: 'Ativo',
  })

  // Create a driver with hashed password
  const hashedPassword = await Bun.password.hash(driverPassword, {
    algorithm: 'bcrypt',
    cost: 4,
  })

  const driverResult = await db
    .insert(drivers)
    .values({
      nome: 'Test Driver',
      cpf: `${Date.now()}`.slice(-11),
      email: `driver-${Date.now()}@example.com`,
      password: hashedPassword,
      telefone: '11999999999',
      rua: 'Rua Teste',
      cnh: 'AB',
      numCnh: `${Date.now()}`.slice(-11),
      laudoToxicologico: 'Aprovado',
      mopp: 'Sim',
      status: 'Ativo',
    })
    .returning({ id: drivers.id })

  testDriverId = driverResult[0]!.id

  // Create some measurements for the driver
  await db.insert(measurements).values([
    {
      client: 'Client A',
      contractDate: '2026-01-15',
      amountToPay: '1500.00',
      aliquot: '5.00',
      iss: '75.00',
      ir: '22.50',
      driver: 'Test Driver',
      driverId: testDriverId,
      plate: 'ABC-1234',
      userId: testUserId,
      status: 'Em Aberto',
    },
    {
      client: 'Client B',
      contractDate: '2026-01-20',
      amountToPay: '2000.00',
      aliquot: '5.00',
      iss: '100.00',
      ir: '30.00',
      driver: 'Test Driver',
      driverId: testDriverId,
      plate: 'DEF-5678',
      userId: testUserId,
      status: 'Em Aberto',
    },
  ])
}

async function loginDriver(): Promise<string> {
  const driverData = await db.select({ email: drivers.email }).from(drivers).limit(1)

  const formBody = new URLSearchParams({
    username: driverData[0]!.email,
    password: driverPassword,
  }).toString()

  const request = new Request('http://localhost/login/driver-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formBody,
  })

  const response = await app.handle(request)
  const data = (await response.json()) as { access_token: string }
  return data.access_token
}

beforeAll(async () => {
  await setupTestDb()
  db = getTestDb()
  app = createTestApp()
})

afterAll(async () => {
  await teardownTestDb()
})

beforeEach(async () => {
  await cleanSpecificTables(TABLES_TO_CLEAN)
  clearDriverSessions()
  await seedTestData()
})

afterEach(() => {
  clearDriverSessions()
})

describe('Legacy Compat Controller', () => {
  // -----------------------------------------------------------
  // POST /login/driver-token
  // -----------------------------------------------------------
  describe('POST /login/driver-token', () => {
    test('returns access_token with form-urlencoded body', async () => {
      const driverData = await db.select({ email: drivers.email }).from(drivers).limit(1)

      const formBody = new URLSearchParams({
        username: driverData[0]!.email,
        password: driverPassword,
      }).toString()

      const request = new Request('http://localhost/login/driver-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formBody,
      })

      const response = await app.handle(request)
      expect(response.status).toBe(200)

      const data = (await response.json()) as { access_token: string }
      expect(data).toHaveProperty('access_token')
      expect(typeof data.access_token).toBe('string')
      expect(data.access_token.length).toBeGreaterThan(10)
    })

    test('returns access_token with JSON body', async () => {
      const driverData = await db.select({ email: drivers.email }).from(drivers).limit(1)

      const response = await testRequest(app, 'POST', '/login/driver-token', {
        body: {
          username: driverData[0]!.email,
          password: driverPassword,
        },
      })

      expect(response.status).toBe(200)
      const data = (await response.json()) as { access_token: string }
      expect(data).toHaveProperty('access_token')
    })

    test('returns 401 with invalid credentials', async () => {
      const formBody = new URLSearchParams({
        username: 'nonexistent@example.com',
        password: 'wrong',
      }).toString()

      const request = new Request('http://localhost/login/driver-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formBody,
      })

      const response = await app.handle(request)
      expect(response.status).toBe(401)
    })

    test('returns 401 with missing credentials', async () => {
      const formBody = new URLSearchParams({}).toString()

      const request = new Request('http://localhost/login/driver-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formBody,
      })

      const response = await app.handle(request)
      expect(response.status).toBe(401)
    })
  })

  // -----------------------------------------------------------
  // GET /drivers/me
  // -----------------------------------------------------------
  describe('GET /drivers/me', () => {
    test('returns driver profile with valid token', async () => {
      const token = await loginDriver()

      const response = await testGet(app, '/drivers/me', {
        headers: { Authorization: `Bearer ${token}` },
      })

      expect(response.status).toBe(200)
      const data = (await response.json()) as Record<string, unknown>
      expect(data).toHaveProperty('id')
      expect(data).toHaveProperty('email')
      expect(data).toHaveProperty('nome')
      expect(data).toHaveProperty('name')
      expect(data.role).toBe('driver')
      expect(data.status).toBe('Ativo')
    })

    test('returns 401 without token', async () => {
      const response = await testGet(app, '/drivers/me')
      expect(response.status).toBe(401)
    })

    test('returns 401 with invalid token', async () => {
      const response = await testGet(app, '/drivers/me', {
        headers: { Authorization: 'Bearer invalid-token' },
      })
      expect(response.status).toBe(401)
    })
  })

  // -----------------------------------------------------------
  // GET /medicoes/por-motorista/:driver_id
  // -----------------------------------------------------------
  describe('GET /medicoes/por-motorista/:driver_id', () => {
    test('returns measurements array with snake_case fields', async () => {
      const token = await loginDriver()

      const response = await testGet(app, `/medicoes/por-motorista/${testDriverId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      expect(response.status).toBe(200)
      const data = (await response.json()) as Record<string, unknown>[]
      expect(Array.isArray(data)).toBe(true)
      expect(data.length).toBe(2)

      // Verify snake_case field mapping
      const first = data[0]!
      expect(first).toHaveProperty('id')
      expect(first).toHaveProperty('client')
      expect(first).toHaveProperty('contract_date')
      expect(first).toHaveProperty('amount_to_pay')
      expect(first).toHaveProperty('net_weight')
      expect(first).toHaveProperty('final_disposition')
      expect(first).toHaveProperty('aliquot')
      expect(first).toHaveProperty('iss')
      expect(first).toHaveProperty('ir')
      expect(first).toHaveProperty('driver')
      expect(first).toHaveProperty('driver_id')
      expect(first).toHaveProperty('plate')
      expect(first).toHaveProperty('status')
      expect(first).toHaveProperty('created_at')
    })

    test('returns empty array for driver with no measurements', async () => {
      // Create another driver with no measurements
      const hashedPw = await Bun.password.hash('Pass123!', { algorithm: 'bcrypt', cost: 4 })
      const otherDriver = await db
        .insert(drivers)
        .values({
          nome: 'Empty Driver',
          cpf: `${Date.now() + 1}`.slice(-11),
          email: `empty-driver-${Date.now()}@example.com`,
          password: hashedPw,
          telefone: '11888888888',
          rua: 'Rua Vazia',
          cnh: 'B',
          numCnh: `${Date.now() + 1}`.slice(-11),
          laudoToxicologico: 'Aprovado',
          mopp: 'Não',
          status: 'Ativo',
        })
        .returning({ id: drivers.id })

      const token = await loginDriver()

      const response = await testGet(app, `/medicoes/por-motorista/${otherDriver[0]!.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      expect(response.status).toBe(200)
      const data = (await response.json()) as unknown[]
      expect(data).toEqual([])
    })

    test('returns 401 without token', async () => {
      const response = await testGet(app, `/medicoes/por-motorista/${testDriverId}`)
      expect(response.status).toBe(401)
    })
  })

  // -----------------------------------------------------------
  // PUT /medicoes/editar/:id
  // -----------------------------------------------------------
  describe('PUT /medicoes/editar/:id', () => {
    test('updates measurement fields via multipart form-data', async () => {
      const token = await loginDriver()

      // Get a measurement ID
      const measurementRows = await db.select({ id: measurements.id }).from(measurements).limit(1)
      const measurementId = measurementRows[0]!.id

      const formData = new FormData()
      formData.append('tipoMedicao', 'Basculante')
      formData.append('observations', 'Updated via legacy endpoint')

      const request = new Request(`http://localhost/medicoes/editar/${measurementId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })

      const response = await app.handle(request)
      expect(response.status).toBe(200)

      const data = (await response.json()) as { message: string }
      expect(data.message).toBe('Medição atualizada com sucesso')
    })

    test('returns success even with empty form (no fields to update)', async () => {
      const token = await loginDriver()

      const measurementRows = await db.select({ id: measurements.id }).from(measurements).limit(1)
      const measurementId = measurementRows[0]!.id

      const formData = new FormData()

      const request = new Request(`http://localhost/medicoes/editar/${measurementId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })

      const response = await app.handle(request)
      expect(response.status).toBe(200)
    })

    test('returns 401 without token', async () => {
      const formData = new FormData()
      formData.append('status', 'Aprovado')

      const request = new Request('http://localhost/medicoes/editar/1', {
        method: 'PUT',
        body: formData,
      })

      const response = await app.handle(request)
      expect(response.status).toBe(401)
    })
  })
})
