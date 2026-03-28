import { randomUUID } from 'node:crypto'
import { Elysia } from 'elysia'
import { createContextLogger } from '@/shared/infra/logging/logger'

const httpLogger = createContextLogger('HTTP')

export const loggerPlugin = new Elysia({ name: 'logger-plugin' })
  .derive({ as: 'global' }, ({ request }) => {
    const requestId = request.headers.get('x-request-id') ?? randomUUID()
    const log = httpLogger.child({ requestId })
    return { requestId, log }
  })
  .onBeforeHandle({ as: 'global' }, ({ request, log }) => {
    const url = new URL(request.url)
    log.info({ method: request.method, path: url.pathname }, 'request started')
  })
  .onAfterHandle({ as: 'global' }, ({ request, set, requestId, log }) => {
    set.headers['x-request-id'] = requestId
    const url = new URL(request.url)
    log.info(
      { method: request.method, path: url.pathname, status: set.status ?? 200 },
      'request completed'
    )
  })
