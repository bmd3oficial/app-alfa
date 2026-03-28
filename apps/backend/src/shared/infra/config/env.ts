import { z } from 'zod'

const envSchema = z
  .object({
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    PORT: z.coerce.number().default(4000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    BETTER_AUTH_SECRET: z.string().min(16, 'BETTER_AUTH_SECRET must be at least 16 characters'),
    BETTER_AUTH_URL: z.string().url().optional(),
    FRONTEND_URL: z.string().optional(),
    ALLOWED_ORIGINS: z.string().optional(),
    KURRENTDB_CONNECTION_STRING: z.string().optional(),
    KURRENTDB_MAX_RETRIES: z.coerce.number().default(5),
    KURRENTDB_RETRY_DELAY_MS: z.coerce.number().default(1000),
    KURRENTDB_STREAM_PREFIX: z.string().default('alfa'),
    FILE_STORAGE_TYPE: z.enum(['local', 'minio', 's3']).default('local'),
    MINIO_ENDPOINT: z.string().url().optional(),
    MINIO_BUCKET: z.string().optional().default('alfa-uploads'),
    MINIO_REGION: z.string().optional().default('us-east-1'),
    MINIO_ACCESS_KEY: z.string().optional(),
    MINIO_SECRET_KEY: z.string().optional(),
    DB_POOL_MAX: z.coerce.number().min(1).max(100).default(20),
    DB_IDLE_TIMEOUT: z.coerce.number().min(0).default(300),
    DB_CONNECT_TIMEOUT: z.coerce.number().min(1).default(30),
    DB_MAX_LIFETIME: z.coerce.number().min(0).default(3600),
    DB_STATEMENT_TIMEOUT: z.coerce.number().min(1000).default(30000),
    LOG_RETENTION_DAYS: z.coerce.number().min(1).default(90),
    RESEND_API_KEY: z.string().min(1).optional(),
    RESEND_FROM_EMAIL: z.string().email().default('noreply@alfa.com.br'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
  })
  .refine((data) => data.NODE_ENV !== 'production' || !!data.BETTER_AUTH_URL, {
    message: 'BETTER_AUTH_URL is required in production',
    path: ['BETTER_AUTH_URL'],
  })

export type Env = z.infer<typeof envSchema>

export function validateEnv(): Env {
  const result = envSchema.safeParse(process.env)
  if (!result.success) {
    console.error('Environment validation failed:')
    for (const issue of result.error.issues) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`)
    }
    throw new Error('Invalid environment configuration. Check the errors above.')
  }
  return result.data
}
