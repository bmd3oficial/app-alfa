import { Elysia } from 'elysia'
import { auth } from '@/auth/infra/auth.config'
import { UnauthorizedError } from '@/shared/errors/domain-error'

export const authPlugin = new Elysia({ name: 'auth-plugin' })
  .derive({ as: 'scoped' }, async ({ request }) => {
    let session = await auth.api.getSession({
      headers: request.headers,
    })

    // Retry up to 2 times if session is null - handles transient CONNECTION_CLOSED
    // errors where BetterAuth internally catches the DB error and returns null.
    // postgres.js reconnects transparently on the next query.
    if (!session && request.headers.get('Authorization')) {
      for (let retry = 0; retry < 2 && !session; retry++) {
        await new Promise((r) => setTimeout(r, 50))
        session = await auth.api.getSession({
          headers: request.headers,
        })
      }
    }

    return {
      session: session?.session ?? null,
      user: session?.user ?? null,
    }
  })
  .macro({
    requireAuth: (enabled: boolean) => ({
      beforeHandle: ({ session, user }) => {
        if (enabled && (!session || !user)) {
          throw new UnauthorizedError('Authentication required')
        }
      },
    }),
  })
