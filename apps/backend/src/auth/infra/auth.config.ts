import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { bearer } from 'better-auth/plugins'
import { SESSION_EXPIRY_SECONDS, SESSION_UPDATE_AGE_SECONDS } from '@/shared/domain/constants/time'
import { buildAllowedOrigins } from '@/shared/infra/config/cors-origins'
import { db } from '@/shared/infra/database/connection'
import { authAccounts, sessions, users, verification } from '@/shared/infra/database/schema/auth'
import { sendEmail } from '@/shared/infra/services/email.service'

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: users,
      session: sessions,
      account: authAccounts,
      verification: verification,
    },
    transaction: true,
  }),
  plugins: [
    bearer(), 
  ],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    password: {
      verify: async ({ hash, password }) => {
        // Support bcrypt hashes migrated from FastAPI (passlib)
        if (hash.startsWith('$2b$') || hash.startsWith('$2a$')) {
          return Bun.password.verify(password, hash)
        }
        // Default BetterAuth verification (scrypt)
        const { verifyPassword } = await import('better-auth/crypto')
        return verifyPassword({ hash, password })
      },
    },
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: 'Redefinição de senha — Alfa Logística',
        html: `
          <p>Olá,</p>
          <p>Você solicitou a redefinição da sua senha no sistema Alfa Logística.</p>
          <p><a href="${url}" style="background:#0066cc;color:white;padding:10px 20px;text-decoration:none;border-radius:4px;">Redefinir senha</a></p>
          <p>Este link expira em 1 hora. Se você não solicitou isso, ignore este email.</p>
        `,
      })
    },
  },
  session: {
    expiresIn: SESSION_EXPIRY_SECONDS,
    updateAge: SESSION_UPDATE_AGE_SECONDS,
  },
  trustedOrigins: buildAllowedOrigins(),
})
