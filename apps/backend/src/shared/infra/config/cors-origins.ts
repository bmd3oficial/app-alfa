/**
 * Builds a deduplicated list of allowed origins for CORS and BetterAuth trustedOrigins.
 *
 * Sources (in order):
 *   1. FRONTEND_URL  – primary frontend
 *   2. ALLOWED_ORIGINS – comma-separated extra origins (staging, admin panels, etc.)
 *   3. localhost:3000 + localhost:4000 in non-production environments
 */
export function buildAllowedOrigins(): string[] {
  const origins: string[] = []

  if (process.env.FRONTEND_URL) {
    origins.push(process.env.FRONTEND_URL)
  }

  if (process.env.ALLOWED_ORIGINS) {
    const extra = process.env.ALLOWED_ORIGINS.split(',')
      .map((o) => o.trim())
      .filter(Boolean)
    origins.push(...extra)
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.push('http://localhost:3000', 'http://localhost:4000')
  }

  return [...new Set(origins)]
}
