import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { validateEnv } from '@/shared/infra/config/env'

describe('validateEnv', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    // Set minimum required env vars for a valid configuration
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/testdb'
    process.env.BETTER_AUTH_SECRET = 'a-secret-that-is-long-enough'
  })

  afterEach(() => {
    // Restore original environment
    process.env = { ...originalEnv }
  })

  it('should pass with valid required environment variables', () => {
    const env = validateEnv()
    expect(env.DATABASE_URL).toBe('postgresql://user:pass@localhost:5432/testdb')
    expect(env.BETTER_AUTH_SECRET).toBe('a-secret-that-is-long-enough')
  })

  it('should apply default values when optional vars are missing', () => {
    delete process.env.PORT
    delete process.env.NODE_ENV
    delete process.env.KURRENTDB_MAX_RETRIES
    delete process.env.KURRENTDB_RETRY_DELAY_MS
    delete process.env.KURRENTDB_STREAM_PREFIX

    const env = validateEnv()
    expect(env.PORT).toBe(4000)
    expect(env.NODE_ENV).toBe('development')
    expect(env.KURRENTDB_MAX_RETRIES).toBe(5)
    expect(env.KURRENTDB_RETRY_DELAY_MS).toBe(1000)
    expect(env.KURRENTDB_STREAM_PREFIX).toBe('alfa')
  })

  it('should throw when DATABASE_URL is missing', () => {
    delete process.env.DATABASE_URL
    expect(() => validateEnv()).toThrow('Invalid environment configuration')
  })

  it('should throw when DATABASE_URL is empty', () => {
    process.env.DATABASE_URL = ''
    expect(() => validateEnv()).toThrow('Invalid environment configuration')
  })

  it('should throw when BETTER_AUTH_SECRET is missing', () => {
    delete process.env.BETTER_AUTH_SECRET
    expect(() => validateEnv()).toThrow('Invalid environment configuration')
  })

  it('should throw when BETTER_AUTH_SECRET is too short', () => {
    process.env.BETTER_AUTH_SECRET = 'short'
    expect(() => validateEnv()).toThrow('Invalid environment configuration')
  })

  it('should accept BETTER_AUTH_SECRET with exactly 16 characters', () => {
    process.env.BETTER_AUTH_SECRET = '1234567890123456'
    const env = validateEnv()
    expect(env.BETTER_AUTH_SECRET).toBe('1234567890123456')
  })

  it('should coerce PORT from string to number', () => {
    process.env.PORT = '8080'
    const env = validateEnv()
    expect(env.PORT).toBe(8080)
  })

  it('should reject invalid NODE_ENV values', () => {
    process.env.NODE_ENV = 'staging'
    expect(() => validateEnv()).toThrow('Invalid environment configuration')
  })

  it('should accept all valid NODE_ENV values', () => {
    for (const nodeEnv of ['development', 'production', 'test']) {
      process.env.NODE_ENV = nodeEnv
      const env = validateEnv()
      expect(env.NODE_ENV).toBe(nodeEnv)
    }
  })

  it('should accept optional FRONTEND_URL', () => {
    process.env.FRONTEND_URL = 'http://localhost:3000'
    const env = validateEnv()
    expect(env.FRONTEND_URL).toBe('http://localhost:3000')
  })

  it('should accept optional ALLOWED_ORIGINS', () => {
    process.env.ALLOWED_ORIGINS = 'http://foo.com,http://bar.com'
    const env = validateEnv()
    expect(env.ALLOWED_ORIGINS).toBe('http://foo.com,http://bar.com')
  })

  it('should accept optional BETTER_AUTH_URL when valid URL', () => {
    process.env.BETTER_AUTH_URL = 'http://localhost:4000'
    const env = validateEnv()
    expect(env.BETTER_AUTH_URL).toBe('http://localhost:4000')
  })

  it('should reject BETTER_AUTH_URL when not a valid URL', () => {
    process.env.BETTER_AUTH_URL = 'not-a-url'
    expect(() => validateEnv()).toThrow('Invalid environment configuration')
  })

  it('should coerce KURRENTDB_MAX_RETRIES from string to number', () => {
    process.env.KURRENTDB_MAX_RETRIES = '3'
    const env = validateEnv()
    expect(env.KURRENTDB_MAX_RETRIES).toBe(3)
  })

  it('should report all validation errors, not just the first', () => {
    delete process.env.DATABASE_URL
    delete process.env.BETTER_AUTH_SECRET

    // The function should throw but should have logged multiple errors
    // We test that it throws the summary error
    expect(() => validateEnv()).toThrow('Invalid environment configuration')
  })
})
