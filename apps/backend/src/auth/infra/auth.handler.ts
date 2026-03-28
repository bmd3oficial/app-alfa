import { Elysia } from 'elysia'
import { auth } from './auth.config'

export const authHandler = new Elysia({ prefix: '/api/auth' }).all('/*', async ({ request }) => {
  return auth.handler(request)
})
