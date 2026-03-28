/**
 * Performance Benchmark Suite
 *
 * Measures response time for key endpoints across all 3 BCs.
 * Target: < 200ms p95 for all endpoints.
 *
 * Uses app.handle() (in-process) so network latency is excluded.
 * This measures pure application processing time.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import type { Elysia } from 'elysia'
import { clearPermissionCache } from '@/auth/infra/guards/permission.guard'
import {
  createTestUserWithPermissions,
  getAuthHeaders,
  resetTestUserCounter,
  TEST_PERMISSIONS,
} from '../helpers/auth.helper'
import { createTestApp, getJsonResponse, testGet, testPost, testRequest } from '../helpers/test-app'
import { cleanTables, getTestDb, setupTestDb, teardownTestDb } from '../helpers/test-db'

// ============================================================
// HELPERS
// ============================================================

function percentile(arr: number[], p: number): number {
  const sorted = [...arr].sort((a, b) => a - b)
  const index = Math.ceil((p / 100) * sorted.length) - 1
  return sorted[Math.max(0, index)]
}

function formatStats(latencies: number[]) {
  return {
    min: Math.min(...latencies).toFixed(1),
    max: Math.max(...latencies).toFixed(1),
    avg: (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1),
    p50: percentile(latencies, 50).toFixed(1),
    p95: percentile(latencies, 95).toFixed(1),
    p99: percentile(latencies, 99).toFixed(1),
    count: latencies.length,
  }
}

async function measureEndpoint(
  fn: () => Promise<Response>,
  iterations: number = 20
): Promise<number[]> {
  const latencies: number[] = []

  // Warm up (1 request)
  await fn()

  for (let i = 0; i < iterations; i++) {
    const start = performance.now()
    await fn()
    const duration = performance.now() - start
    latencies.push(duration)
  }

  return latencies
}

// ============================================================
// TESTS
// ============================================================

describe('Performance Benchmarks', () => {
  let app: Elysia
  let authHeaders: Record<string, string>
  const P95_TARGET_MS = 200

  beforeAll(async () => {
    await setupTestDb()
    app = createTestApp()
  })

  afterAll(async () => {
    await teardownTestDb()
  })

  beforeEach(async () => {
    await cleanTables()
    clearPermissionCache()
    resetTestUserCounter()

    const db = getTestDb()
    const user = await createTestUserWithPermissions(db, [
      'view_finance',
      'create_finance',
      'view_incidents',
      'create_incidents',
      TEST_PERMISSIONS.OPERATIONS.VIEW,
      TEST_PERMISSIONS.OPERATIONS.CREATE,
    ])
    authHeaders = getAuthHeaders(user.token)
  })

  describe('Finance BC Performance', () => {
    it('POST /financeiro/contas should respond < 200ms p95', async () => {
      const latencies = await measureEndpoint(async () => {
        return testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: 'Perf Test',
            responsible: 'Admin',
            value: '100.00',
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: 'Provider',
            accountType: 'pagar',
          },
          { headers: authHeaders }
        )
      })

      const stats = formatStats(latencies)
      console.log('[PERF] POST /financeiro/contas:', stats)
      expect(percentile(latencies, 95)).toBeLessThan(P95_TARGET_MS)
    })

    it('GET /financeiro/contas should respond < 200ms p95', async () => {
      // Seed some data
      for (let i = 0; i < 10; i++) {
        await testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: `Type ${i}`,
            responsible: 'Admin',
            value: `${i * 100}.00`,
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: `Provider ${i}`,
            accountType: i % 2 === 0 ? 'pagar' : 'receber',
          },
          { headers: authHeaders }
        )
      }

      const latencies = await measureEndpoint(async () => {
        return testGet(app, '/api/v1/financeiro/contas', { headers: authHeaders })
      })

      const stats = formatStats(latencies)
      console.log('[PERF] GET /financeiro/contas:', stats)
      expect(percentile(latencies, 95)).toBeLessThan(P95_TARGET_MS)
    })

    it('GET /financeiro/resumo should respond < 200ms p95', async () => {
      // Seed data
      for (let i = 0; i < 5; i++) {
        await testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: `Type ${i}`,
            responsible: 'Admin',
            value: `${i * 100}.00`,
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: `Provider ${i}`,
            accountType: 'pagar',
          },
          { headers: authHeaders }
        )
      }

      const latencies = await measureEndpoint(async () => {
        return testGet(app, '/api/v1/financeiro/resumo', { headers: authHeaders })
      })

      const stats = formatStats(latencies)
      console.log('[PERF] GET /financeiro/resumo:', stats)
      expect(percentile(latencies, 95)).toBeLessThan(P95_TARGET_MS)
    })
  })

  describe('Incidents BC Performance', () => {
    it('POST /ocorrencias should respond < 200ms p95', async () => {
      const latencies = await measureEndpoint(async () => {
        return testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: 'Perf Test',
            driver: 'Driver',
            location: 'Location',
            date: '2026-02-13',
            time: '10:00',
          },
          { headers: authHeaders }
        )
      })

      const stats = formatStats(latencies)
      console.log('[PERF] POST /ocorrencias:', stats)
      expect(percentile(latencies, 95)).toBeLessThan(P95_TARGET_MS)
    })

    it('GET /ocorrencias should respond < 200ms p95', async () => {
      // Seed data
      for (let i = 0; i < 10; i++) {
        await testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: `Type ${i}`,
            driver: `Driver ${i}`,
            location: `Location ${i}`,
            date: '2026-02-13',
            time: '10:00',
          },
          { headers: authHeaders }
        )
      }

      const latencies = await measureEndpoint(async () => {
        return testGet(app, '/api/v1/ocorrencias', { headers: authHeaders })
      })

      const stats = formatStats(latencies)
      console.log('[PERF] GET /ocorrencias:', stats)
      expect(percentile(latencies, 95)).toBeLessThan(P95_TARGET_MS)
    })
  })

  describe('Operations BC Performance', () => {
    it('POST /operations should respond < 200ms p95', async () => {
      const latencies = await measureEndpoint(async () => {
        return testPost(
          app,
          '/api/v1/operations',
          {
            title: 'Perf Test',
            plannedDate: '2026-04-01T08:00:00.000Z',
          },
          { headers: authHeaders }
        )
      })

      const stats = formatStats(latencies)
      console.log('[PERF] POST /operations:', stats)
      expect(percentile(latencies, 95)).toBeLessThan(P95_TARGET_MS)
    })

    it('GET /operations should respond < 200ms p95', async () => {
      // Seed data
      for (let i = 0; i < 10; i++) {
        await testPost(
          app,
          '/api/v1/operations',
          {
            title: `Op ${i}`,
            plannedDate: '2026-04-01T08:00:00.000Z',
          },
          { headers: authHeaders }
        )
      }

      const latencies = await measureEndpoint(async () => {
        return testGet(app, '/api/v1/operations', { headers: authHeaders })
      })

      const stats = formatStats(latencies)
      console.log('[PERF] GET /operations:', stats)
      expect(percentile(latencies, 95)).toBeLessThan(P95_TARGET_MS)
    })

    it('POST /operations/:id/start should respond < 200ms p95', async () => {
      // Pre-create operations for status transitions
      const ids: number[] = []
      for (let i = 0; i < 20; i++) {
        const r = await testPost(
          app,
          '/api/v1/operations',
          { title: `Start Perf ${i}`, plannedDate: '2026-04-01T08:00:00.000Z' },
          { headers: authHeaders }
        )
        const d = await getJsonResponse<any>(r)
        ids.push(d.data.id)
      }

      const latencies: number[] = []
      for (const id of ids) {
        const start = performance.now()
        await testPost(app, `/api/v1/operations/${id}/start`, {}, { headers: authHeaders })
        latencies.push(performance.now() - start)
      }

      const stats = formatStats(latencies)
      console.log('[PERF] POST /operations/:id/start:', stats)
      expect(percentile(latencies, 95)).toBeLessThan(P95_TARGET_MS)
    })
  })

  describe('Concurrent Load Test', () => {
    it('should handle 10 concurrent Finance creates', async () => {
      const start = performance.now()
      const promises = Array.from({ length: 10 }, (_, i) =>
        testPost(
          app,
          '/api/v1/financeiro/contas',
          {
            transactionType: `Concurrent ${i}`,
            responsible: 'Admin',
            value: `${i * 100}.00`,
            dueDate: '2026-03-15T00:00:00.000Z',
            provider: `Provider ${i}`,
            accountType: 'pagar',
          },
          { headers: authHeaders }
        )
      )

      const responses = await Promise.all(promises)
      const duration = performance.now() - start

      // All should succeed
      for (const response of responses) {
        expect(response.status).toBe(200)
      }

      console.log(`[PERF] 10 concurrent Finance creates: ${duration.toFixed(1)}ms total`)
    })

    it('should handle 10 concurrent Incident creates', async () => {
      const start = performance.now()
      const promises = Array.from({ length: 10 }, (_, i) =>
        testPost(
          app,
          '/api/v1/ocorrencias',
          {
            incidentType: `Concurrent ${i}`,
            driver: `Driver ${i}`,
            location: `Location ${i}`,
            date: '2026-02-13',
            time: '10:00',
          },
          { headers: authHeaders }
        )
      )

      const responses = await Promise.all(promises)
      const duration = performance.now() - start

      for (const response of responses) {
        expect(response.status).toBe(200)
      }

      console.log(`[PERF] 10 concurrent Incident creates: ${duration.toFixed(1)}ms total`)
    })

    it('should handle 10 concurrent Operation creates', async () => {
      const start = performance.now()
      const promises = Array.from({ length: 10 }, (_, i) =>
        testPost(
          app,
          '/api/v1/operations',
          {
            title: `Concurrent Op ${i}`,
            plannedDate: '2026-04-01T08:00:00.000Z',
          },
          { headers: authHeaders }
        )
      )

      const responses = await Promise.all(promises)
      const duration = performance.now() - start

      for (const response of responses) {
        expect(response.status).toBe(200)
      }

      console.log(`[PERF] 10 concurrent Operation creates: ${duration.toFixed(1)}ms total`)
    })

    it('should handle mixed concurrent requests across all 3 BCs', async () => {
      const start = performance.now()

      const promises = [
        // 3 Finance
        ...Array.from({ length: 3 }, (_, i) =>
          testPost(
            app,
            '/api/v1/financeiro/contas',
            {
              transactionType: `Mixed Finance ${i}`,
              responsible: 'Admin',
              value: '100.00',
              dueDate: '2026-03-15T00:00:00.000Z',
              provider: 'Provider',
              accountType: 'pagar',
            },
            { headers: authHeaders }
          )
        ),
        // 3 Incidents
        ...Array.from({ length: 3 }, (_, i) =>
          testPost(
            app,
            '/api/v1/ocorrencias',
            {
              incidentType: `Mixed Incident ${i}`,
              driver: `Driver ${i}`,
              location: `Location ${i}`,
              date: '2026-02-13',
              time: '10:00',
            },
            { headers: authHeaders }
          )
        ),
        // 3 Operations
        ...Array.from({ length: 3 }, (_, i) =>
          testPost(
            app,
            '/api/v1/operations',
            {
              title: `Mixed Op ${i}`,
              plannedDate: '2026-04-01T08:00:00.000Z',
            },
            { headers: authHeaders }
          )
        ),
        // 1 read each
        testGet(app, '/api/v1/financeiro/contas', { headers: authHeaders }),
        testGet(app, '/api/v1/ocorrencias', { headers: authHeaders }),
        testGet(app, '/api/v1/operations', { headers: authHeaders }),
      ]

      const responses = await Promise.all(promises)
      const duration = performance.now() - start

      for (const response of responses) {
        expect(response.status).toBe(200)
      }

      console.log(`[PERF] 12 mixed concurrent requests: ${duration.toFixed(1)}ms total`)
    })
  })
})
