import { describe, expect, it } from 'bun:test'
import { Elysia, t } from 'elysia'
import { ZodError, z } from 'zod'
import {
  ConflictError,
  DomainError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '@/shared/errors/domain-error'
import { errorPlugin } from '@/shared/infra/plugins/error.plugin'

/**
 * Helper to create a test app with the error plugin and a route that throws.
 */
function createAppWithError(errorFactory: () => never) {
  return new Elysia().use(errorPlugin).get('/test', () => errorFactory())
}

describe('errorPlugin', () => {
  describe('ZodError handling', () => {
    it('should return 422 for ZodError', async () => {
      const app = createAppWithError(() => {
        const schema = z.object({ name: z.string(), age: z.number() })
        schema.parse({ name: 123, age: 'not-a-number' })
        throw new Error('unreachable')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      expect(res.status).toBe(422)
    })

    it('should return success: false for ZodError', async () => {
      const app = createAppWithError(() => {
        z.object({ email: z.string().email() }).parse({ email: 'invalid' })
        throw new Error('unreachable')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      const body = await res.json()
      expect(body.success).toBe(false)
    })

    it('should return error message "Validation Error" for ZodError', async () => {
      const app = createAppWithError(() => {
        z.string().parse(42)
        throw new Error('unreachable')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      const body = await res.json()
      expect(body.error).toBe('Validation Error')
    })

    it('should return details array with field and message for ZodError', async () => {
      const app = createAppWithError(() => {
        z.object({ name: z.string() }).parse({ name: 123 })
        throw new Error('unreachable')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      const body = await res.json()
      expect(body.details).toBeArray()
      expect(body.details.length).toBeGreaterThan(0)
      expect(body.details[0]).toHaveProperty('field')
      expect(body.details[0]).toHaveProperty('message')
    })
  })

  describe('Elysia built-in validation error handling', () => {
    it('should return 422 for Elysia schema validation errors', async () => {
      const app = new Elysia().use(errorPlugin).post('/test', ({ body }) => ({ received: body }), {
        body: t.Object({
          name: t.String(),
          age: t.Number(),
        }),
      })

      const res = await app.handle(
        new Request('http://localhost/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 123, age: 'invalid' }),
        })
      )

      expect(res.status).toBe(422)
    })

    it('should return success: false for Elysia schema validation errors', async () => {
      const app = new Elysia().use(errorPlugin).post('/test', ({ body }) => ({ received: body }), {
        body: t.Object({ name: t.String() }),
      })

      const res = await app.handle(
        new Request('http://localhost/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 123 }),
        })
      )

      const body = await res.json()
      expect(body.success).toBe(false)
      expect(body.error).toBe('Validation Error')
      expect(body.details).toBeArray()
    })
  })

  describe('Domain ValidationError handling (should remain 400)', () => {
    it('should return 400 for domain ValidationError', async () => {
      const app = createAppWithError(() => {
        throw new ValidationError('Name is required', 'name')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      expect(res.status).toBe(400)
    })

    it('should include field in response for domain ValidationError', async () => {
      const app = createAppWithError(() => {
        throw new ValidationError('Email is invalid', 'email')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      const body = await res.json()
      expect(body.success).toBe(false)
      expect(body.error).toBe('Email is invalid')
      expect(body.code).toBe('VALIDATION_ERROR')
      expect(body.field).toBe('email')
    })
  })

  describe('Other domain error handling', () => {
    it('should return 404 for NotFoundError', async () => {
      const app = createAppWithError(() => {
        throw new NotFoundError('User', '123')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      expect(res.status).toBe(404)

      const body = await res.json()
      expect(body.success).toBe(false)
      expect(body.code).toBe('NOT_FOUND')
    })

    it('should return 401 for UnauthorizedError', async () => {
      const app = createAppWithError(() => {
        throw new UnauthorizedError()
      })

      const res = await app.handle(new Request('http://localhost/test'))
      expect(res.status).toBe(401)
    })

    it('should return 403 for ForbiddenError', async () => {
      const app = createAppWithError(() => {
        throw new ForbiddenError()
      })

      const res = await app.handle(new Request('http://localhost/test'))
      expect(res.status).toBe(403)
    })

    it('should return 409 for ConflictError', async () => {
      const app = createAppWithError(() => {
        throw new ConflictError('Duplicate entry')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      expect(res.status).toBe(409)
    })

    it('should return 400 for generic DomainError', async () => {
      const app = createAppWithError(() => {
        throw new DomainError('Something went wrong', 'SOME_CODE')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      expect(res.status).toBe(400)
    })

    it('should return 500 for unknown errors', async () => {
      const app = createAppWithError(() => {
        throw new Error('unexpected')
      })

      const res = await app.handle(new Request('http://localhost/test'))
      expect(res.status).toBe(500)

      const body = await res.json()
      expect(body.success).toBe(false)
      expect(body.error).toBe('Internal Server Error')
    })
  })
})
