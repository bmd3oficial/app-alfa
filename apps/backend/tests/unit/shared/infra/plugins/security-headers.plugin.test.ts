import { describe, expect, it } from 'bun:test'
import { Elysia } from 'elysia'
import { securityHeadersPlugin } from '@/shared/infra/plugins/security-headers.plugin'

describe('securityHeadersPlugin', () => {
  const app = new Elysia().use(securityHeadersPlugin).get('/test', () => 'ok')

  it('should set X-Content-Type-Options header', async () => {
    const res = await app.handle(new Request('http://localhost/test'))
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
  })

  it('should set X-Frame-Options header', async () => {
    const res = await app.handle(new Request('http://localhost/test'))
    expect(res.headers.get('X-Frame-Options')).toBe('DENY')
  })

  it('should set X-XSS-Protection header to 0', async () => {
    const res = await app.handle(new Request('http://localhost/test'))
    expect(res.headers.get('X-XSS-Protection')).toBe('0')
  })

  it('should set Strict-Transport-Security header', async () => {
    const res = await app.handle(new Request('http://localhost/test'))
    expect(res.headers.get('Strict-Transport-Security')).toBe('max-age=31536000; includeSubDomains')
  })

  it('should set Content-Security-Policy header', async () => {
    const res = await app.handle(new Request('http://localhost/test'))
    expect(res.headers.get('Content-Security-Policy')).toBe("default-src 'self'")
  })

  it('should set Referrer-Policy header', async () => {
    const res = await app.handle(new Request('http://localhost/test'))
    expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
  })

  it('should set Permissions-Policy header', async () => {
    const res = await app.handle(new Request('http://localhost/test'))
    expect(res.headers.get('Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=()')
  })

  it('should not interfere with the response body', async () => {
    const res = await app.handle(new Request('http://localhost/test'))
    const body = await res.text()
    expect(body).toBe('ok')
  })

  it('should set all 7 security headers at once', async () => {
    const res = await app.handle(new Request('http://localhost/test'))

    const expectedHeaders = [
      'X-Content-Type-Options',
      'X-Frame-Options',
      'X-XSS-Protection',
      'Strict-Transport-Security',
      'Content-Security-Policy',
      'Referrer-Policy',
      'Permissions-Policy',
    ]

    for (const header of expectedHeaders) {
      expect(res.headers.has(header)).toBe(true)
    }
  })
})
