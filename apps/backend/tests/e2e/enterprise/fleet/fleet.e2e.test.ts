/**
 * E2E Tests: Fleet Controller Endpoints
 *
 * Tests the fleet management endpoints:
 *
 * Vehicle Endpoints:
 * - POST /api/v1/fleet/vehicles - Create vehicle
 * - GET /api/v1/fleet/vehicles/:id - Get vehicle by ID
 * - GET /api/v1/fleet/vehicles/placa/:placa - Get vehicle by placa
 * - GET /api/v1/fleet/vehicles - List vehicles
 * - PUT /api/v1/fleet/vehicles/:id - Update vehicle
 * - DELETE /api/v1/fleet/vehicles/:id - Delete vehicle (soft delete)
 * - GET /api/v1/fleet/vehicles/expiring-documents - Get expiring documents
 * - PATCH /api/v1/fleet/vehicles/:id/document-status - Update document status
 *
 * Driver Endpoints:
 * - POST /api/v1/fleet/drivers - Create driver
 * - GET /api/v1/fleet/drivers/:id - Get driver by ID
 * - GET /api/v1/fleet/drivers/cpf/:cpf - Get driver by CPF
 * - GET /api/v1/fleet/drivers - List drivers
 * - PUT /api/v1/fleet/drivers/:id - Update driver
 * - DELETE /api/v1/fleet/drivers/:id - Delete driver (soft delete)
 * - GET /api/v1/fleet/drivers/expiring-cnh - Get expiring CNHs
 *
 * Vehicle Attachment & Comment Endpoints:
 * - POST /api/v1/fleet/vehicles/:id/attachments - Upload vehicle attachment
 * - GET /api/v1/fleet/vehicles/:id/attachments - List vehicle attachments
 * - POST /api/v1/fleet/vehicles/:id/comments - Create vehicle comment
 * - GET /api/v1/fleet/vehicles/:id/comments - List vehicle comments
 *
 * Driver Attachment & Comment Endpoints:
 * - POST /api/v1/fleet/drivers/:id/attachments - Upload driver attachment
 * - GET /api/v1/fleet/drivers/:id/attachments - List driver attachments
 * - POST /api/v1/fleet/drivers/:id/comments - Create driver comment
 * - GET /api/v1/fleet/drivers/:id/comments - List driver comments
 *
 * NOTE: E2E tests ONLY cover success scenarios (happy path).
 * Error scenarios (not found, duplicate placa/cpf/cnh, validation errors, etc.)
 * are covered by unit and integration tests.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import {
  cleanSpecificTables,
  cleanTables,
  createTestApp,
  createTestFile,
  createTestUserWithPermissions,
  getAuthHeaders,
  getJsonResponse,
  type SuccessResponse,
  setupTestDb,
  type TestDatabase,
  teardownTestDb,
  testGet,
  testPost,
  testPostFormData,
  testRequest,
} from '../../../helpers'

describe('Fleet E2E', () => {
  let app: ReturnType<typeof createTestApp>
  let db: TestDatabase
  let authHeaders: Record<string, string>

  beforeAll(async () => {
    db = await setupTestDb()
    app = createTestApp()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanSpecificTables([
      'comments',
      'vehicle_attachments',
      'vehicles',
      'driver_attachments',
      'drivers',
      'implement_attachments',
      'implements',
      'supply_attachments',
      'supplies',
    ])
    clearPermissionCache()

    const { token } = await createTestUserWithPermissions(
      db,
      ['create_fleet', 'view_fleet', 'edit_fleet', 'delete_fleet'],
      {
        email: `fleet-e2e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.com`,
        name: 'Fleet E2E Tester',
      }
    )
    authHeaders = getAuthHeaders(token)
  })

  // ==========================================================================
  // SUCCESS SCENARIOS ONLY
  // ==========================================================================

  describe('POST /api/v1/fleet/vehicles', () => {
    it('should create a vehicle successfully', async () => {
      // Arrange
      const vehicleData = {
        placa: 'ABC-1234',
        chassi: 'CHASSIS123',
        tipo: 'Caminhão',
        categoria: 'Pesado',
        modelo: 'Volvo FH 540',
        anoFabricacao: 2020,
        anoModelo: 2021,
      }

      // Act
      const response = await testPost(app, '/api/v1/fleet/vehicles', vehicleData, {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            placa: string
            chassi: string
            tipo: string
            categoria: string
            modelo: string
            anoFabricacao: number
            anoModelo: number
            ipvaStatus: string
            createdAt: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.placa).toBe('ABC-1234')
      expect(data.data.chassi).toBe('CHASSIS123')
      expect(data.data.tipo).toBe('Caminhão')
      expect(data.data.categoria).toBe('Pesado')
      expect(data.data.modelo).toBe('Volvo FH 540')
      expect(data.data.anoFabricacao).toBe(2020)
      expect(data.data.anoModelo).toBe(2021)
      expect(data.data.ipvaStatus).toBe('Não possui') // Auto-calculated
    })
  })

  describe('GET /api/v1/fleet/vehicles/:id', () => {
    it('should get a vehicle by ID successfully', async () => {
      // Arrange - Create a vehicle first
      const createResponse = await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'DEF-5678',
          chassi: 'CHASSIS456',
          tipo: 'Van',
          modelo: 'Sprinter',
          anoFabricacao: 2022,
          anoModelo: 2023,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const vehicleId = createData.data.id

      // Act
      const response = await testGet(app, `/api/v1/fleet/vehicles/${vehicleId}`, {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            placa: string
            chassi: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(vehicleId)
      expect(data.data.placa).toBe('DEF-5678')
      expect(data.data.chassi).toBe('CHASSIS456')
    })
  })

  describe('GET /api/v1/fleet/vehicles/placa/:placa', () => {
    it('should get a vehicle by placa successfully', async () => {
      // Arrange - Create a vehicle first
      await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'GHI-9999',
          chassi: 'CHASSIS789',
          tipo: 'Caminhonete',
          modelo: 'Hilux',
          anoFabricacao: 2023,
          anoModelo: 2024,
        },
        { headers: authHeaders }
      )

      // Act
      const response = await testGet(app, '/api/v1/fleet/vehicles/placa/GHI-9999', {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            placa: string
            chassi: string
            tipo: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.placa).toBe('GHI-9999')
      expect(data.data.chassi).toBe('CHASSIS789')
      expect(data.data.tipo).toBe('Caminhonete')
    })
  })

  describe('GET /api/v1/fleet/vehicles', () => {
    it('should list vehicles successfully', async () => {
      // Arrange - Create multiple vehicles
      await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'JKL-1111',
          chassi: 'CHASSIS111',
          tipo: 'Caminhão',
          categoria: 'Pesado',
          modelo: 'Scania R450',
          anoFabricacao: 2021,
          anoModelo: 2022,
        },
        { headers: authHeaders }
      )
      await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'MNO-2222',
          chassi: 'CHASSIS222',
          tipo: 'Van',
          modelo: 'Ducato',
          anoFabricacao: 2022,
          anoModelo: 2023,
        },
        { headers: authHeaders }
      )

      // Act
      const response = await testGet(app, '/api/v1/fleet/vehicles', {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<
            Array<{
              placa: string
              tipo: string
            }>
          >
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(data.data.length).toBeGreaterThanOrEqual(2)
    })

    it('should filter vehicles by tipo', async () => {
      // Arrange - Create vehicles of different types
      await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'PQR-3333',
          chassi: 'CHASSIS333',
          tipo: 'Caminhão',
          modelo: 'Mercedes Actros',
          anoFabricacao: 2020,
          anoModelo: 2021,
        },
        { headers: authHeaders }
      )
      await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'STU-4444',
          chassi: 'CHASSIS444',
          tipo: 'Van',
          modelo: 'Sprinter',
          anoFabricacao: 2021,
          anoModelo: 2022,
        },
        { headers: authHeaders }
      )

      // Act
      const response = await testGet(app, '/api/v1/fleet/vehicles?tipo=Van', {
        headers: authHeaders,
      })
      const data = await getJsonResponse<SuccessResponse<Array<{ tipo: string }>>>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.every((v) => v.tipo === 'Van')).toBe(true)
    })
  })

  describe('PUT /api/v1/fleet/vehicles/:id', () => {
    it('should update a vehicle successfully', async () => {
      // Arrange - Create a vehicle first
      const createResponse = await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'VWX-5555',
          chassi: 'CHASSIS555',
          tipo: 'Caminhão',
          modelo: 'Volvo FH',
          anoFabricacao: 2019,
          anoModelo: 2020,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const vehicleId = createData.data.id

      // Act
      const updateData = {
        tipo: 'Caminhonete',
        anoFabricacao: 2021,
      }
      const response = await testRequest(app, 'PUT', `/api/v1/fleet/vehicles/${vehicleId}`, {
        body: updateData,
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            tipo: string
            anoFabricacao: number
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(vehicleId)
      expect(data.data.tipo).toBe('Caminhonete')
      expect(data.data.anoFabricacao).toBe(2021)
    })
  })

  describe('DELETE /api/v1/fleet/vehicles/:id', () => {
    it('should soft delete a vehicle successfully', async () => {
      // Arrange - Create a vehicle first
      const createResponse = await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'YZA-6666',
          chassi: 'CHASSIS666',
          tipo: 'Van',
          modelo: 'Ducato',
          anoFabricacao: 2022,
          anoModelo: 2023,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const vehicleId = createData.data.id

      // Act
      const response = await testRequest(app, 'DELETE', `/api/v1/fleet/vehicles/${vehicleId}`, {
        headers: authHeaders,
      })
      const data = await getJsonResponse<{ success: boolean; message: string }>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('Vehicle deleted successfully')

      // Verify vehicle no longer appears in list (soft deleted)
      const listResponse = await testGet(app, '/api/v1/fleet/vehicles', {
        headers: authHeaders,
      })
      const listData = await getJsonResponse<SuccessResponse<Array<{ id: string }>>>(listResponse)
      expect(listData.data.every((v) => v.id !== vehicleId)).toBe(true)
    })
  })

  describe('GET /api/v1/fleet/vehicles/expiring-documents', () => {
    it('should get expiring documents successfully', async () => {
      // Arrange - Create a vehicle with expiring IPVA
      const futureDate = new Date()
      futureDate.setDate(futureDate.getDate() + 15) // 15 days from now

      await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'BCD-7777',
          chassi: 'CHASSIS777',
          tipo: 'Caminhão',
          modelo: 'Scania R450',
          anoFabricacao: 2020,
          anoModelo: 2021,
          ipvaValidUntil: futureDate.toISOString(),
        },
        { headers: authHeaders }
      )

      // Act
      const response = await testGet(app, '/api/v1/fleet/vehicles/expiring-documents?days=30', {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<
            Array<{
              vehicle: { placa: string }
              documentType: string
              daysUntilExpiration: number
            }>
          >
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      // Should include the vehicle with expiring IPVA
      const expiringIpva = data.data.find(
        (d) => d.vehicle.placa === 'BCD-7777' && d.documentType === 'ipva'
      )
      expect(expiringIpva).toBeDefined()
      expect(expiringIpva?.daysUntilExpiration).toBeLessThanOrEqual(30)
    })
  })

  describe('PATCH /api/v1/fleet/vehicles/:id/document-status', () => {
    it('should update document status successfully', async () => {
      // Arrange - Create a vehicle first
      const createResponse = await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'EFG-8888',
          chassi: 'CHASSIS888',
          tipo: 'Caminhonete',
          modelo: 'Ranger',
          anoFabricacao: 2023,
          anoModelo: 2024,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const vehicleId = createData.data.id

      // Act
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 1) // 1 year from now

      const updateData = {
        documentType: 'ipva' as const,
        validUntil: futureDate.toISOString(),
      }
      const response = await testRequest(
        app,
        'PATCH',
        `/api/v1/fleet/vehicles/${vehicleId}/document-status`,
        {
          body: updateData,
          headers: authHeaders,
        }
      )
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            ipvaStatus: string
            ipvaValidUntil: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(vehicleId)
      expect(data.data.ipvaStatus).toBe('Em dia') // Auto-calculated
      expect(data.data.ipvaValidUntil).toBeDefined()
    })
  })

  // ==========================================================================
  // DRIVER ENDPOINTS (E2E - Success Scenarios Only)
  // ==========================================================================

  describe('POST /api/v1/fleet/drivers', () => {
    it('should create a driver successfully', async () => {
      // Arrange
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2) // 2 years from now

      const driverData = {
        name: 'João Silva',
        cpf: '11144477735', // Valid CPF with check digits
        cnh: '12345678901',
        cnhCategory: 'AB',
        cnhValidUntil: futureDate.toISOString(),
        phone: '11999999999',
        email: 'joao@example.com',
      }

      // Act
      const response = await testPost(app, '/api/v1/fleet/drivers', driverData, {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            name: string
            cpf: string
            cnh: string
            cnhCategory: string
            cnhStatus: string
            status: string
            createdAt: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.name).toBe('João Silva')
      expect(data.data.cpf).toBe('11144477735') // Valid CPF
      expect(data.data.cnh).toBe('12345678901')
      expect(data.data.cnhCategory).toBe('AB')
      expect(data.data.cnhStatus).toBe('Em dia') // Auto-calculated
      expect(data.data.status).toBe('Ativo')
    })
  })

  describe('GET /api/v1/fleet/drivers/:id', () => {
    it('should get a driver by ID successfully', async () => {
      // Arrange - Create a driver first
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2)

      const createResponse = await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'Maria Santos',
          cpf: '52998224725', // Valid CPF
          cnh: '98765432109',
          cnhCategory: 'D',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11888888888',
          email: 'maria@example.com',
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const driverId = createData.data.id

      // Act
      const response = await testGet(app, `/api/v1/fleet/drivers/${driverId}`, {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            name: string
            cpf: string
            cnh: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(driverId)
      expect(data.data.name).toBe('Maria Santos')
      expect(data.data.cpf).toBe('52998224725') // Valid CPF
      expect(data.data.cnh).toBe('98765432109')
    })
  })

  describe('GET /api/v1/fleet/drivers/cpf/:cpf', () => {
    it('should get a driver by CPF successfully', async () => {
      // Arrange - Create a driver first
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2)

      await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'Pedro Costa',
          cpf: '86734718000', // Valid CPF
          cnh: '22222222222',
          cnhCategory: 'AB',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11777777777',
          email: 'pedro@example.com',
        },
        { headers: authHeaders }
      )

      // Act
      const response = await testGet(app, '/api/v1/fleet/drivers/cpf/86734718000', {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            name: string
            cpf: string
            cnh: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.name).toBe('Pedro Costa')
      expect(data.data.cpf).toBe('86734718000') // Valid CPF
      expect(data.data.cnh).toBe('22222222222')
    })
  })

  describe('GET /api/v1/fleet/drivers', () => {
    it('should list drivers successfully', async () => {
      // Arrange - Create multiple drivers
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2)

      await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'Driver 1',
          cpf: '39053344705', // Valid CPF
          cnh: '44444444444',
          cnhCategory: 'AB',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11666666666',
          email: 'driver1@example.com',
        },
        { headers: authHeaders }
      )
      await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'Driver 2',
          cpf: '92826337807', // Valid CPF
          cnh: '66666666666',
          cnhCategory: 'D',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11555555555',
          email: 'driver2@example.com',
        },
        { headers: authHeaders }
      )

      // Act
      const response = await testGet(app, '/api/v1/fleet/drivers', {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<
            Array<{
              name: string
              cnhCategory: string
            }>
          >
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      expect(data.data.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('PUT /api/v1/fleet/drivers/:id', () => {
    it('should update a driver successfully', async () => {
      // Arrange - Create a driver first
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2)

      const createResponse = await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'Carlos Alves',
          cpf: '43136536436', // Valid CPF
          cnh: '88888888888',
          cnhCategory: 'AB',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11444444444',
          email: 'carlos@example.com',
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const driverId = createData.data.id

      // Act
      const updateData = {
        name: 'Carlos Alves Updated',
        phone: '11333333333',
        cnhCategory: 'D',
      }
      const response = await testRequest(app, 'PUT', `/api/v1/fleet/drivers/${driverId}`, {
        body: updateData,
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: string
            name: string
            phone: string
            cnhCategory: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(driverId)
      expect(data.data.name).toBe('Carlos Alves Updated')
      expect(data.data.phone).toBe('11333333333')
      expect(data.data.cnhCategory).toBe('D')
    })
  })

  describe('DELETE /api/v1/fleet/drivers/:id', () => {
    it('should soft delete a driver successfully', async () => {
      // Arrange - Create a driver first
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2)

      const createResponse = await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'Ana Paula',
          cpf: '60375618503', // Valid CPF
          cnh: '00000000000',
          cnhCategory: 'AB',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11222222222',
          email: 'ana@example.com',
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const driverId = createData.data.id

      // Act
      const response = await testRequest(app, 'DELETE', `/api/v1/fleet/drivers/${driverId}`, {
        headers: authHeaders,
      })
      const data = await getJsonResponse<{ success: boolean; message: string }>(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('Driver deleted successfully')

      // Verify driver no longer appears in list (soft deleted)
      const listResponse = await testGet(app, '/api/v1/fleet/drivers', {
        headers: authHeaders,
      })
      const listData = await getJsonResponse<SuccessResponse<Array<{ id: string }>>>(listResponse)
      expect(listData.data.every((d) => d.id !== driverId)).toBe(true)
    })
  })

  describe('GET /api/v1/fleet/drivers/expiring-cnh', () => {
    it('should get expiring CNHs successfully', async () => {
      // Arrange - Create a driver with expiring CNH
      const today = new Date()
      const expiringDate = new Date(today)
      expiringDate.setDate(expiringDate.getDate() + 15) // 15 days from now

      await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'Driver Expiring Soon',
          cpf: '13983020666', // Valid CPF
          cnh: '55566677788',
          cnhCategory: 'AB',
          cnhValidUntil: expiringDate.toISOString(),
          phone: '11111111111',
          email: 'expiring@example.com',
        },
        { headers: authHeaders }
      )

      // Act
      const response = await testGet(app, '/api/v1/fleet/drivers/expiring-cnh?days=30', {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<
            Array<{
              id: string
              name: string
              cpf: string
              cnhValidUntil: string
            }>
          >
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(Array.isArray(data.data)).toBe(true)
      // Should include the driver with expiring CNH
      const expiringDriver = data.data.find((d) => d.driver.name === 'Driver Expiring Soon')
      expect(expiringDriver).toBeDefined()
      expect(expiringDriver?.driver.cpf).toBe('13983020666') // Valid CPF
    })
  })

  // ==========================================================================
  // VEHICLE ATTACHMENTS & COMMENTS (E2E - Success Scenarios Only)
  // ==========================================================================

  describe('POST /api/v1/fleet/vehicles/:id/attachments', () => {
    it('should upload a vehicle attachment successfully', async () => {
      // Arrange - Create a vehicle first
      const createResponse = await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'ZAA-1001',
          chassi: `CHATT${Date.now()}`,
          tipo: 'Caminhão',
          modelo: 'Volvo FH',
          anoFabricacao: 2022,
          anoModelo: 2023,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const vehicleId = createData.data.id

      const formData = new FormData()
      formData.append('file', createTestFile('PDF content', 'vehicle-doc.pdf', 'application/pdf'))
      formData.append('description', 'Vehicle document')

      // Act
      const response = await testPostFormData(
        app,
        `/api/v1/fleet/vehicles/${vehicleId}/attachments`,
        formData,
        { headers: authHeaders }
      )
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: number
            vehicleId: number
            filename: string
            originalFilename: string
            contentType: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBeDefined()
      expect(data.data.vehicleId).toBe(Number(vehicleId))
      expect(data.data.originalFilename).toBe('vehicle-doc.pdf')
      expect(data.data.contentType).toBe('application/pdf')
    })
  })

  describe('GET /api/v1/fleet/vehicles/:id/attachments', () => {
    it('should list vehicle attachments successfully', async () => {
      // Arrange - Create a vehicle and upload an attachment
      const createResponse = await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'ZBB-1002',
          chassi: `CHLAT${Date.now()}`,
          tipo: 'Van',
          modelo: 'Sprinter',
          anoFabricacao: 2021,
          anoModelo: 2022,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const vehicleId = createData.data.id

      const formData = new FormData()
      formData.append('file', createTestFile('Content', 'list-test.txt', 'text/plain'))
      await testPostFormData(app, `/api/v1/fleet/vehicles/${vehicleId}/attachments`, formData, {
        headers: authHeaders,
      })

      // Act
      const response = await testGet(app, `/api/v1/fleet/vehicles/${vehicleId}/attachments`, {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            attachments: Array<{ id: number; vehicleId: number; originalFilename: string }>
            total: number
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.attachments.length).toBeGreaterThanOrEqual(1)
      expect(data.data.total).toBeGreaterThanOrEqual(1)
    })
  })

  describe('POST /api/v1/fleet/vehicles/:id/comments', () => {
    it('should create a vehicle comment successfully', async () => {
      // Arrange - Create a vehicle first
      const createResponse = await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'ZCC-1003',
          chassi: `CHCMT${Date.now()}`,
          tipo: 'Caminhão',
          modelo: 'Scania R450',
          anoFabricacao: 2020,
          anoModelo: 2021,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const vehicleId = createData.data.id

      // Act
      const response = await testPost(
        app,
        `/api/v1/fleet/vehicles/${vehicleId}/comments`,
        { text: 'Vehicle needs maintenance check' },
        { headers: authHeaders }
      )
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: number
            text: string
            vehicleId: number
            userId: string
            createdAt: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBeDefined()
      expect(data.data.text).toBe('Vehicle needs maintenance check')
      expect(data.data.vehicleId).toBe(Number(vehicleId))
      expect(data.data.userId).toBeDefined()
    })
  })

  describe('GET /api/v1/fleet/vehicles/:id/comments', () => {
    it('should list vehicle comments successfully', async () => {
      // Arrange - Create a vehicle and add a comment
      const createResponse = await testPost(
        app,
        '/api/v1/fleet/vehicles',
        {
          placa: 'ZDD-1004',
          chassi: `CHLCM${Date.now()}`,
          tipo: 'Caminhonete',
          modelo: 'Hilux',
          anoFabricacao: 2023,
          anoModelo: 2024,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const vehicleId = createData.data.id

      await testPost(
        app,
        `/api/v1/fleet/vehicles/${vehicleId}/comments`,
        { text: 'First vehicle comment' },
        { headers: authHeaders }
      )

      // Act
      const response = await testGet(app, `/api/v1/fleet/vehicles/${vehicleId}/comments`, {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            comments: Array<{ id: number; text: string; vehicleId: number }>
            total: number
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.comments.length).toBeGreaterThanOrEqual(1)
      expect(data.data.total).toBeGreaterThanOrEqual(1)
      expect(data.data.comments[0]!.text).toBe('First vehicle comment')
    })
  })

  // ==========================================================================
  // DRIVER ATTACHMENTS & COMMENTS (E2E - Success Scenarios Only)
  // ==========================================================================

  describe('POST /api/v1/fleet/drivers/:id/attachments', () => {
    it('should upload a driver attachment successfully', async () => {
      // Arrange - Create a driver first
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2)

      const createResponse = await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'Attachment Driver',
          cpf: '54821963728',
          cnh: '77711122233',
          cnhCategory: 'D',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11999887766',
          email: `att-driver-${Date.now()}@example.com`,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const driverId = createData.data.id

      const formData = new FormData()
      formData.append('file', createTestFile('Driver PDF', 'driver-doc.pdf', 'application/pdf'))
      formData.append('description', 'Driver document')

      // Act
      const response = await testPostFormData(
        app,
        `/api/v1/fleet/drivers/${driverId}/attachments`,
        formData,
        { headers: authHeaders }
      )
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: number
            driverId: number
            filename: string
            originalFilename: string
            contentType: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBeDefined()
      expect(data.data.driverId).toBe(Number(driverId))
      expect(data.data.originalFilename).toBe('driver-doc.pdf')
      expect(data.data.contentType).toBe('application/pdf')
    })
  })

  describe('GET /api/v1/fleet/drivers/:id/attachments', () => {
    it('should list driver attachments successfully', async () => {
      // Arrange - Create a driver and upload an attachment
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2)

      const createResponse = await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'List Att Driver',
          cpf: '71938524004',
          cnh: '77722233344',
          cnhCategory: 'AB',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11998877665',
          email: `lat-driver-${Date.now()}@example.com`,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const driverId = createData.data.id

      const formData = new FormData()
      formData.append('file', createTestFile('Content', 'driver-list.txt', 'text/plain'))
      await testPostFormData(app, `/api/v1/fleet/drivers/${driverId}/attachments`, formData, {
        headers: authHeaders,
      })

      // Act
      const response = await testGet(app, `/api/v1/fleet/drivers/${driverId}/attachments`, {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            attachments: Array<{ id: number; driverId: number; originalFilename: string }>
            total: number
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.attachments.length).toBeGreaterThanOrEqual(1)
      expect(data.data.total).toBeGreaterThanOrEqual(1)
    })
  })

  describe('POST /api/v1/fleet/drivers/:id/comments', () => {
    it('should create a driver comment successfully', async () => {
      // Arrange - Create a driver first
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2)

      const createResponse = await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'Comment Driver',
          cpf: '36218795446',
          cnh: '77733344455',
          cnhCategory: 'E',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11997766554',
          email: `cmt-driver-${Date.now()}@example.com`,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const driverId = createData.data.id

      // Act
      const response = await testPost(
        app,
        `/api/v1/fleet/drivers/${driverId}/comments`,
        { text: 'Driver completed training' },
        { headers: authHeaders }
      )
      const data =
        await getJsonResponse<
          SuccessResponse<{
            id: number
            text: string
            driverId: number
            userId: string
            createdAt: string
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBeDefined()
      expect(data.data.text).toBe('Driver completed training')
      expect(data.data.driverId).toBe(Number(driverId))
      expect(data.data.userId).toBeDefined()
    })
  })

  describe('GET /api/v1/fleet/drivers/:id/comments', () => {
    it('should list driver comments successfully', async () => {
      // Arrange - Create a driver and add a comment
      const futureDate = new Date()
      futureDate.setFullYear(futureDate.getFullYear() + 2)

      const createResponse = await testPost(
        app,
        '/api/v1/fleet/drivers',
        {
          name: 'List Comment Driver',
          cpf: '82467103978',
          cnh: '77744455566',
          cnhCategory: 'AB',
          cnhValidUntil: futureDate.toISOString(),
          phone: '11996655443',
          email: `lcm-driver-${Date.now()}@example.com`,
        },
        { headers: authHeaders }
      )
      const createData = await getJsonResponse<SuccessResponse<{ id: string }>>(createResponse)
      const driverId = createData.data.id

      await testPost(
        app,
        `/api/v1/fleet/drivers/${driverId}/comments`,
        { text: 'First driver comment' },
        { headers: authHeaders }
      )

      // Act
      const response = await testGet(app, `/api/v1/fleet/drivers/${driverId}/comments`, {
        headers: authHeaders,
      })
      const data =
        await getJsonResponse<
          SuccessResponse<{
            comments: Array<{ id: number; text: string; driverId: number }>
            total: number
          }>
        >(response)

      // Assert
      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.comments.length).toBeGreaterThanOrEqual(1)
      expect(data.data.total).toBeGreaterThanOrEqual(1)
      expect(data.data.comments[0]!.text).toBe('First driver comment')
    })
  })
})
