/**
 * Test App Helper
 *
 * Creates an Elysia app instance for E2E testing.
 * Uses app.handle() to process requests without starting a real HTTP server.
 *
 * This approach is faster and more reliable than making actual HTTP requests.
 */

import { cors } from '@elysiajs/cors'
import { Elysia } from 'elysia'
import { authController } from '@/auth/infra/auth.controller'
import { authHandler } from '@/auth/infra/auth.handler'
import { clientsController } from '@/enterprise/clients/presentation/http/clients.controller'
import { contractsController } from '@/enterprise/contracts/presentation/http/contracts.controller'
import { createFinanceDependencies } from '@/enterprise/finance/infrastructure/finance.factory'
import { financeController } from '@/enterprise/finance/presentation/http/finance.controller'
import { fleetController } from '@/enterprise/fleet/presentation/http/fleet.controller'
import { permissionGroupsController } from '@/enterprise/identity/presentation/http/permission-groups.controller'
import { permissionsController } from '@/enterprise/identity/presentation/http/permissions.controller'
import { usersController } from '@/enterprise/identity/presentation/http/users.controller'
import { registerIncidentFinanceHandler } from '@/enterprise/incidents/application/event-handlers/create-finance-account-on-incident.handler'
import { incidentsController } from '@/enterprise/incidents/presentation/http/incidents.controller'
import { measurementsController } from '@/enterprise/measurements/presentation/http/measurements.controller'
import { operationsController } from '@/enterprise/operations/presentation/http/operations.controller'
import {
  supplierCategoriesController,
  supplierContractsController,
  suppliersController,
} from '@/enterprise/suppliers/presentation/http/suppliers.controller'
import { dashboardController } from '@/enterprise/system/presentation/http/dashboard.controller'
import { notificationsController } from '@/notifications/presentation/http/notification.controller'
import { db } from '@/shared/infra/database/connection'
import { InMemoryEventBus } from '@/shared/infra/events/in-memory-event-bus'
import { legacyCompatController } from '@/shared/infra/http/legacy-compat.controller'
import { errorPlugin } from '@/shared/infra/plugins/error.plugin'
import { setGlobalEventBus } from '@/shared/infra/plugins/event-bus.plugin'
import { getGlobalFileStorage } from '@/shared/infra/plugins/file-storage.plugin'
import { logsController } from '@/system-logs/infra/http/logs.controller'
import { systemLogsController } from '@/system-logs/infra/http/system-logs.controller'

// Initialize EventBus for tests - MUST be called before app is used
const testEventBus = new InMemoryEventBus()
setGlobalEventBus(testEventBus)

// Register incident -> finance integration handler (mirrors index.ts setup)
const financeDeps = createFinanceDependencies(db, testEventBus, getGlobalFileStorage())
registerIncidentFinanceHandler(testEventBus, financeDeps.useCases.createAccount)

/**
 * Creates a fresh Elysia app instance for testing.
 *
 * Note: This creates a minimal app without:
 * - KurrentDB/EventBus (uses InMemoryEventBus mock)
 * - Swagger documentation
 * - Graceful shutdown handlers
 *
 * This is intentional for testing purposes.
 */
export function createTestApp(): Elysia {
  const app = new Elysia()
    .use(
      cors({
        origin: true, // Allow all origins in tests
        credentials: true,
      })
    )
    .use(errorPlugin)
    .use(authHandler)
    .use(legacyCompatController)
    .group('/api/v1', (app) =>
      app
        .use(authController)
        .use(usersController)
        .use(permissionGroupsController)
        .use(permissionsController)
        .use(logsController)
        .use(systemLogsController)
        .use(suppliersController)
        .use(supplierCategoriesController)
        .use(supplierContractsController)
        .use(clientsController)
        .use(contractsController)
        .use(measurementsController)
        .use(fleetController)
        .use(operationsController)
        .use(incidentsController)
        .use(financeController)
        .use(notificationsController)
        .use(dashboardController)
    )
    .get('/health', () => ({
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        database: 'up',
        kurrentdb: 'up',
      },
    }))

  return app
}

/**
 * Helper to make a request to the test app.
 *
 * @param app - The Elysia app instance
 * @param method - HTTP method
 * @param path - Request path (e.g., '/api/v1/auth/login')
 * @param options - Request options (body, headers)
 * @returns Response object
 *
 * @example
 * ```typescript
 * const app = createTestApp()
 * const response = await testRequest(app, 'POST', '/api/v1/auth/login', {
 *   body: { email: 'test@example.com', password: 'password123' },
 * })
 * const data = await response.json()
 * ```
 */
export async function testRequest(
  app: Elysia,
  method: string,
  path: string,
  options?: {
    body?: unknown
    headers?: Record<string, string>
  }
): Promise<Response> {
  const url = `http://localhost${path}`
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options?.headers,
  }

  const request = new Request(url, {
    method,
    headers,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  })

  return app.handle(request)
}

/**
 * Helper to make a GET request.
 */
export async function testGet(
  app: Elysia,
  path: string,
  options?: { headers?: Record<string, string> }
): Promise<Response> {
  return testRequest(app, 'GET', path, options)
}

/**
 * Helper to make a POST request.
 */
export async function testPost(
  app: Elysia,
  path: string,
  body?: unknown,
  options?: { headers?: Record<string, string> }
): Promise<Response> {
  return testRequest(app, 'POST', path, { body, ...options })
}

/**
 * Helper to make a PUT request.
 */
export async function testPut(
  app: Elysia,
  path: string,
  body?: unknown,
  options?: { headers?: Record<string, string> }
): Promise<Response> {
  return testRequest(app, 'PUT', path, { body, ...options })
}

/**
 * Helper to make a PATCH request.
 */
export async function testPatch(
  app: Elysia,
  path: string,
  body?: unknown,
  options?: { headers?: Record<string, string> }
): Promise<Response> {
  return testRequest(app, 'PATCH', path, { body, ...options })
}

/**
 * Helper to make a DELETE request.
 */
export async function testDelete(
  app: Elysia,
  path: string,
  options?: { headers?: Record<string, string> }
): Promise<Response> {
  return testRequest(app, 'DELETE', path, options)
}

/**
 * Helper to make a multipart form request (file uploads).
 */
export async function testPostFormData(
  app: Elysia,
  path: string,
  formData: FormData,
  options?: { headers?: Record<string, string> }
): Promise<Response> {
  const url = `http://localhost${path}`

  // Don't set Content-Type - let the browser set it with the boundary
  const headers: Record<string, string> = {
    ...options?.headers,
  }

  const request = new Request(url, {
    method: 'POST',
    headers,
    body: formData,
  })

  return app.handle(request)
}

/**
 * Create a test file blob for upload tests.
 */
export function createTestFile(
  content: string = 'test file content',
  filename: string = 'test.txt',
  mimeType: string = 'text/plain'
): File {
  const blob = new Blob([content], { type: mimeType })
  return new File([blob], filename, { type: mimeType })
}

/**
 * Extract JSON response with proper typing.
 */
export async function getJsonResponse<T>(response: Response): Promise<T> {
  return response.json() as Promise<T>
}

/**
 * Standard success response shape.
 */
export interface SuccessResponse<T> {
  success: true
  data: T
}

/**
 * Standard error response shape.
 */
export interface ErrorResponse {
  success: false
  error: {
    code: string
    message: string
  }
}

export type ApiResponse<T> = SuccessResponse<T> | ErrorResponse
