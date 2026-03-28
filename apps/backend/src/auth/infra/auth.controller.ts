import { and, eq } from 'drizzle-orm'
import { Elysia, t } from 'elysia'
import { rateLimit } from 'elysia-rate-limit'
import { GetCurrentUserUseCase } from '@/enterprise/identity/application/use-cases/users/get-current-user.use-case'
import { DrizzleUserRepository } from '@/enterprise/identity/infrastructure/repositories/drizzle-user.repository'
import {
  DRIVER_TOKEN_EXPIRY_MS,
  PASSWORD_COMPLEXITY_ERROR,
  PASSWORD_COMPLEXITY_REGEX,
  PASSWORD_MIN_LENGTH,
  RATE_LIMIT_LOGIN_DURATION_MS,
  RATE_LIMIT_LOGIN_MAX_REQUESTS,
  RATE_LIMIT_REGISTER_DURATION_MS,
  RATE_LIMIT_REGISTER_MAX_REQUESTS,
  USER_NAME_MIN_LENGTH,
} from '@/shared/domain/constants'
import { UnauthorizedError, ValidationError } from '@/shared/errors/domain-error'
import { drivers } from '@/shared/infra/database/schema/fleet'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'
import { eventBusPlugin } from '@/shared/infra/plugins/event-bus.plugin'
import {
  createAuthLoginEvent,
  createAuthLoginFailedEvent,
  createAuthLogoutEvent,
  createAuthPasswordChangedEvent,
  createAuthPasswordResetEvent,
} from '../domain/events/auth.events'
import { auth } from './auth.config'
import {
  forceRefreshDriverProfile,
  getDriverProfile,
  removeDriverSession,
  storeDriverSession,
} from './driver-session.store'
import { permissionGuard } from './guards/permission.guard'

/**
 * Extracts the driver bearer token from the Authorization header.
 */
function extractDriverToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return null
  return authHeader.slice(7)
}

function validatePasswordComplexity(password: string): void {
  if (password.length < PASSWORD_MIN_LENGTH) {
    throw new ValidationError(`Password must be at least ${PASSWORD_MIN_LENGTH} characters long`)
  }
  if (!PASSWORD_COMPLEXITY_REGEX.test(password)) {
    throw new ValidationError(PASSWORD_COMPLEXITY_ERROR)
  }
}

/**
 * Generates a cryptographically secure random token using 256 bits of entropy.
 * Uses crypto.getRandomValues() instead of crypto.randomUUID() for better security.
 */
function generateSecureToken(): string {
  const tokenBytes = new Uint8Array(32)
  crypto.getRandomValues(tokenBytes)

  return Buffer.from(tokenBytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

export const authController = new Elysia({ prefix: '/auth' })
  .use(databasePlugin)
  .use(authPlugin)
  .use(eventBusPlugin)
  .use(permissionGuard)

  .use(
    rateLimit({
      duration: RATE_LIMIT_LOGIN_DURATION_MS,
      max: RATE_LIMIT_LOGIN_MAX_REQUESTS,
      skip: (req) => !req.url.includes('/login'),
    })
  )
  .post(
    '/login',
    async ({ body, request, eventBus }) => {
      const ipAddress =
        request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? undefined
      const userAgent = request.headers.get('user-agent') ?? undefined

      try {
        const result = await auth.api.signInEmail({
          body: {
            email: body.email,
            password: body.password,
          },
          headers: request.headers,
          asResponse: true,
        })

        if (!result.ok) {
          await eventBus.publish(
            createAuthLoginFailedEvent({
              email: body.email,
              reason: 'Invalid credentials',
              ipAddress,
              userAgent,
            })
          )
          throw new UnauthorizedError('Invalid credentials')
        }

        const data = await result.json() as { token: string; user: Record<string, unknown> }

        await eventBus.publish(
          createAuthLoginEvent({
            userId: data.user.id as string,
            email: data.user.email as string,
            ipAddress,
            userAgent,
          })
        )

        // Forward Set-Cookie headers from BetterAuth response
        const setCookieHeaders = result.headers.getSetCookie?.() ?? []
        const headers = new Headers({ 'Content-Type': 'application/json' })
        for (const cookie of setCookieHeaders) {
          headers.append('Set-Cookie', cookie)
        }

        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: data.user,
              token: data.token,
            },
          }),
          { status: 200, headers },
        )
      } catch (error) {
        if (!(error instanceof UnauthorizedError)) {
          await eventBus.publish(
            createAuthLoginFailedEvent({
              email: body.email,
              reason: error instanceof Error ? error.message : 'Unknown error',
              ipAddress,
              userAgent,
            })
          )
        }
        throw error
      }
    },
    {
      body: t.Object({
        email: t.String({ format: 'email' }),
        password: t.String({ minLength: 1 }),
      }),
      detail: {
        tags: ['Auth'],
        summary: 'User login',
        description: 'Authenticate a user with email and password',
      },
    }
  )

  .use(
    rateLimit({
      duration: RATE_LIMIT_REGISTER_DURATION_MS,
      max: RATE_LIMIT_REGISTER_MAX_REQUESTS,
      skip: (req) => !req.url.includes('/register'),
    })
  )
  .post(
    '/register',
    async ({ body, request }) => {
      validatePasswordComplexity(body.password)

      const result = await auth.api.signUpEmail({
        body: {
          email: body.email,
          password: body.password,
          name: body.name,
        },
        headers: request.headers,
      })

      if (!result) {
        throw new ValidationError('Registration failed')
      }

      return {
        success: true,
        data: {
          user: result.user,
        },
      }
    },
    {
      body: t.Object({
        email: t.String({ format: 'email' }),
        password: t.String({ minLength: PASSWORD_MIN_LENGTH }),
        name: t.String({ minLength: USER_NAME_MIN_LENGTH }),
      }),
      detail: {
        tags: ['Auth'],
        summary: 'Register new user',
        description: 'Create a new user account',
      },
    }
  )

  .get(
    '/me',
    async ({ user, db }) => {
      if (!user) {
        throw new UnauthorizedError('Not authenticated')
      }

      const userRepository = new DrizzleUserRepository(db)
      const getCurrentUser = new GetCurrentUserUseCase(userRepository)
      const userData = await getCurrentUser.execute({ userId: user.id })

      return {
        success: true,
        data: userData,
      }
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Auth'],
        summary: 'Get current user profile',
        description: 'Returns the authenticated user profile with permission groups',
      },
    }
  )

  .use(
    rateLimit({
      duration: RATE_LIMIT_LOGIN_DURATION_MS,
      max: RATE_LIMIT_LOGIN_MAX_REQUESTS,
      skip: (req) => !req.url.includes('/login-driver'),
    })
  )
  .post(
    '/login-driver',
    async ({ body, db }) => {
      const driverResult = await db
        .select({
          id: drivers.id,
          nome: drivers.nome,
          email: drivers.email,
          password: drivers.password,
          cpf: drivers.cpf,
          telefone: drivers.telefone,
          status: drivers.status,
        })
        .from(drivers)
        .where(and(eq(drivers.email, body.email), eq(drivers.status, 'Ativo')))
        .limit(1)

      const driver = driverResult[0]
      if (!driver) {
        throw new UnauthorizedError('Invalid credentials or driver not found')
      }

      const isPasswordValid = await Bun.password.verify(body.password, driver.password)

      if (!isPasswordValid) {
        throw new UnauthorizedError('Invalid credentials')
      }

      const sessionToken = generateSecureToken()
      const expiresAt = new Date(Date.now() + DRIVER_TOKEN_EXPIRY_MS)

      // Store driver session for profile refresh support (persisted to DB + cached in memory)
      await storeDriverSession(sessionToken, {
        id: driver.id,
        nome: driver.nome,
        email: driver.email,
        cpf: driver.cpf,
        telefone: driver.telefone,
        status: driver.status,
      }, db)

      return {
        success: true,
        data: {
          type: 'driver' as const,
          driver: {
            id: driver.id,
            nome: driver.nome,
            email: driver.email,
            cpf: driver.cpf,
            telefone: driver.telefone,
          },
          token: sessionToken,
          expiresAt: expiresAt.toISOString(),
        },
      }
    },
    {
      body: t.Object({
        email: t.String({ format: 'email' }),
        password: t.String({ minLength: 1 }),
      }),
      detail: {
        tags: ['Auth'],
        summary: 'Driver mobile app login',
        description: 'Authenticate a driver with email and password for mobile app access',
      },
    }
  )

  .post(
    '/forgot-password',
    async () => {
      // Password reset is admin-only. No email service needed.
      return {
        success: true,
        message: 'Para redefinir sua senha, entre em contato com o administrador do sistema.',
      }
    },
    {
      body: t.Object({
        email: t.String({ format: 'email' }),
      }),
      detail: {
        tags: ['Auth'],
        summary: 'Request password reset',
        description:
          'Returns a message instructing the user to contact an administrator for password reset.',
      },
    }
  )

  .post(
    '/reset-password',
    async ({ body, request, eventBus }) => {
      validatePasswordComplexity(body.password)

      const ipAddress =
        request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? undefined

      try {
        await auth.api.resetPassword({
          body: {
            newPassword: body.password,
            token: body.token,
          },
        })

        await eventBus.publish(
          createAuthPasswordResetEvent({
            userId: 'password-reset',
            email: 'unknown',
            ipAddress,
          })
        )

        return {
          success: true,
          message: 'Password has been reset successfully',
        }
      } catch {
        throw new ValidationError('Invalid or expired reset token')
      }
    },
    {
      body: t.Object({
        token: t.String({ minLength: 1 }),
        password: t.String({ minLength: PASSWORD_MIN_LENGTH }),
      }),
      detail: {
        tags: ['Auth'],
        summary: 'Reset password',
        description: 'Reset password using the token from the email link',
      },
    }
  )

  .post(
    '/change-password',
    async ({ body, request, user, eventBus }) => {
      if (!user) {
        throw new UnauthorizedError('Not authenticated')
      }

      validatePasswordComplexity(body.newPassword)

      if (body.currentPassword === body.newPassword) {
        throw new ValidationError('New password must be different from current password')
      }

      const ipAddress =
        request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? undefined

      try {
        await auth.api.changePassword({
          body: {
            currentPassword: body.currentPassword,
            newPassword: body.newPassword,
          },
          headers: request.headers,
        })

        await eventBus.publish(
          createAuthPasswordChangedEvent({
            userId: user.id,
            email: user.email,
            ipAddress,
          })
        )

        return {
          success: true,
          message: 'Password changed successfully',
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes('password')) {
          throw new UnauthorizedError('Current password is incorrect')
        }
        throw error
      }
    },
    {
      requireAuth: true,
      body: t.Object({
        currentPassword: t.String({ minLength: 1 }),
        newPassword: t.String({ minLength: PASSWORD_MIN_LENGTH }),
      }),
      detail: {
        tags: ['Auth'],
        summary: 'Change password',
        description: 'Change the password for the currently authenticated user',
      },
    }
  )

  .post(
    '/logout',
    async ({ request, user, eventBus }) => {
      try {
        await auth.api.signOut({
          headers: request.headers,
        })

        if (user) {
          await eventBus.publish(
            createAuthLogoutEvent({
              userId: user.id,
              email: user.email,
            })
          )
        }

        return {
          success: true,
          message: 'Logged out successfully',
        }
      } catch {
        return {
          success: true,
          message: 'Logged out successfully',
        }
      }
    },
    {
      detail: {
        tags: ['Auth'],
        summary: 'Logout',
        description: 'Sign out the current user and invalidate the session',
      },
    }
  )

  .get(
    '/driver/me',
    async ({ request, db }) => {
      const token = extractDriverToken(request)
      if (!token) {
        throw new UnauthorizedError('Driver authentication required')
      }

      const profile = await getDriverProfile(token, db)
      if (!profile) {
        throw new UnauthorizedError('Invalid or expired driver session')
      }

      return {
        success: true,
        data: profile,
      }
    },
    {
      detail: {
        tags: ['Auth - Driver'],
        summary: 'Get current driver profile',
        description:
          'Returns the authenticated driver profile. Profile is automatically refreshed from DB every 15 minutes.',
      },
    }
  )

  .post(
    '/driver/refresh-profile',
    async ({ request, db }) => {
      const token = extractDriverToken(request)
      if (!token) {
        throw new UnauthorizedError('Driver authentication required')
      }

      const profile = await forceRefreshDriverProfile(token, db)
      if (!profile) {
        throw new UnauthorizedError('Invalid or expired driver session')
      }

      return {
        success: true,
        data: profile,
      }
    },
    {
      detail: {
        tags: ['Auth - Driver'],
        summary: 'Force refresh driver profile',
        description: 'Forces a fresh profile fetch from the database, bypassing the TTL cache.',
      },
    }
  )

  .post(
    '/driver/logout',
    async ({ request, db }) => {
      const token = extractDriverToken(request)
      if (token) {
        await removeDriverSession(token, db)
      }

      return {
        success: true,
        message: 'Driver logged out successfully',
      }
    },
    {
      detail: {
        tags: ['Auth - Driver'],
        summary: 'Driver logout',
        description: 'Invalidate the driver session token',
      },
    }
  )
