import { Elysia } from 'elysia'
import { httpRequestDuration, httpRequestsTotal } from './metrics-registry'

const UUID_REGEX = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi
const NUMERIC_SEGMENT_REGEX = /\/\d+/g

function normalizePath(path: string): string {
  return path.replace(UUID_REGEX, ':uuid').replace(NUMERIC_SEGMENT_REGEX, '/:id')
}

export const metricsPlugin = new Elysia({ name: 'metrics-plugin' })
  .derive({ as: 'global' }, () => ({
    __metricsStart: performance.now(),
  }))
  .onAfterHandle({ as: 'global' }, ({ request, set, __metricsStart }) => {
    const url = new URL(request.url)
    const path = normalizePath(url.pathname)
    const method = request.method
    const status = String(set.status ?? 200)

    httpRequestsTotal.inc({ method, path, status })
    httpRequestDuration.observe(
      { method, path, status },
      (performance.now() - __metricsStart) / 1000
    )
  })
  .onError({ as: 'global' }, ({ request, set, __metricsStart }) => {
    if (__metricsStart === undefined) return

    const url = new URL(request.url)
    const path = normalizePath(url.pathname)
    const method = request.method
    const status = String(set.status ?? 500)

    httpRequestsTotal.inc({ method, path, status })
    httpRequestDuration.observe(
      { method, path, status },
      (performance.now() - __metricsStart) / 1000
    )
  })
