import { and, eq } from 'drizzle-orm'
import { Elysia, t } from 'elysia'
import { getDriverProfile, storeDriverSession } from '@/auth/infra/driver-session.store'
import { measurementsPlugin } from '@/enterprise/measurements/infrastructure/measurements.plugin'
import { UnauthorizedError } from '@/shared/errors/domain-error'
import { drivers } from '@/shared/infra/database/schema/fleet'
import { databasePlugin } from '@/shared/infra/plugins/database.plugin'

/**
 * Extracts the driver bearer token from the Authorization header.
 */
function extractDriverToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return null
  return authHeader.slice(7)
}

/**
 * Generates a cryptographically secure random token using 256 bits of entropy.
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

/**
 * Legacy compatibility controller for the mobile app (Expo/React Native).
 *
 * The mobile app calls FastAPI-style endpoints that don't exist in the new ElysiaJS backend.
 * This thin adapter maps old routes to existing business logic without duplicating it.
 *
 * Endpoints:
 *   POST /login/driver-token  - Driver login (form-urlencoded)
 *   GET  /drivers/me           - Get current driver profile
 *   GET  /medicoes/por-motorista/:driver_id - List driver measurements
 *   PUT  /medicoes/editar/:id  - Update measurement (multipart form-data)
 */
export const legacyCompatController = new Elysia({ name: 'legacy-compat' })
  .use(databasePlugin)
  .use(measurementsPlugin)

  // 1. POST /login/driver-token (form-urlencoded)
  .post(
    '/login/driver-token',
    async ({ request, db }) => {
      const contentType = request.headers.get('content-type') || ''
      let email: string
      let password: string

      if (contentType.includes('application/x-www-form-urlencoded')) {
        const formData = await request.clone().text()
        const params = new URLSearchParams(formData)
        email = params.get('username') || ''
        password = params.get('password') || ''
      } else {
        // Also handle JSON for flexibility
        const body = (await request.clone().json()) as Record<string, string>
        email = body.username || body.email || ''
        password = body.password || ''
      }

      if (!email || !password) {
        throw new UnauthorizedError('Email and password are required')
      }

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
        .where(and(eq(drivers.email, email), eq(drivers.status, 'Ativo')))
        .limit(1)

      const driver = driverResult[0]
      if (!driver) {
        throw new UnauthorizedError('Invalid credentials or driver not found')
      }

      const isPasswordValid = await Bun.password.verify(password, driver.password)
      if (!isPasswordValid) {
        throw new UnauthorizedError('Invalid credentials')
      }

      const sessionToken = generateSecureToken()
      await storeDriverSession(sessionToken, {
        id: driver.id,
        nome: driver.nome,
        email: driver.email,
        cpf: driver.cpf,
        telefone: driver.telefone,
        status: driver.status,
      }, db)

      return { access_token: sessionToken }
    },
    {
      detail: {
        tags: ['Legacy - Mobile'],
        summary: 'Driver login (legacy form-urlencoded)',
        description:
          'Legacy endpoint for mobile app driver login. Accepts form-urlencoded body with username and password fields.',
      },
    }
  )

  // 2. GET /drivers/me
  .get(
    '/drivers/me',
    async ({ request, db }) => {
      const token = extractDriverToken(request)
      if (!token) throw new UnauthorizedError('Driver authentication required')

      const profile = await getDriverProfile(token, db)
      if (!profile) throw new UnauthorizedError('Invalid or expired driver session')

      return {
        id: profile.id,
        email: profile.email,
        name: profile.nome,
        nome: profile.nome,
        role: 'driver',
        status: profile.status,
        cpf: profile.cpf,
        telefone: profile.telefone,
        created_at: new Date().toISOString(),
      }
    },
    {
      detail: {
        tags: ['Legacy - Mobile'],
        summary: 'Get current driver profile (legacy)',
        description:
          'Legacy endpoint returning flat driver profile for mobile app. Requires Bearer token from /login/driver-token.',
      },
    }
  )

  // 3. GET /medicoes/por-motorista/:driver_id
  .get(
    '/medicoes/por-motorista/:driver_id',
    async ({ request, db, measurements, params }) => {
      const token = extractDriverToken(request)
      if (!token) throw new UnauthorizedError('Driver authentication required')

      const profile = await getDriverProfile(token, db)
      if (!profile) throw new UnauthorizedError('Invalid or expired driver session')

      const driverId = parseInt(params.driver_id, 10)
      const result = await measurements.useCases.listMeasurementsByDriver.execute({ driverId })

      // Map camelCase entity to snake_case for mobile app compatibility
      return result.measurements.map((m) => ({
        id: m.id,
        client: m.client,
        contract_date: m.contractDate,
        time: m.time,
        ticket: m.ticket,
        net_weight: m.netWeight,
        final_disposition: m.finalDisposition,
        amount_to_pay: m.amountToPay,
        aliquot: m.aliquot,
        iss: m.iss,
        ir: m.ir,
        driver: m.driver,
        driver_id: m.driverId,
        plate: m.plate,
        status: m.status,
        contract_info: null,
        created_at: m.createdAt instanceof Date ? m.createdAt.toISOString() : m.createdAt,
      }))
    },
    {
      params: t.Object({ driver_id: t.String() }),
      detail: {
        tags: ['Legacy - Mobile'],
        summary: 'List measurements by driver (legacy)',
        description: 'Legacy endpoint returning snake_case measurements array for mobile app.',
      },
    }
  )

  // 4. PUT /medicoes/editar/:id (multipart form-data)
  .put(
    '/medicoes/editar/:id',
    async ({ request, db, measurements, params }) => {
      const token = extractDriverToken(request)
      if (!token) throw new UnauthorizedError('Driver authentication required')

      const profile = await getDriverProfile(token, db)
      if (!profile) throw new UnauthorizedError('Invalid or expired driver session')

      const measurementId = parseInt(params.id, 10)

      // Parse multipart form data
      const formData = await request.formData()
      const tipoMedicao = formData.get('tipoMedicao') as string | null
      const status = formData.get('status') as string | null
      const observations = formData.get('observations') as string | null

      // Build update data only with provided fields
      const updateData: Record<string, unknown> = {}
      if (tipoMedicao) updateData.tipoMedicao = tipoMedicao
      if (status) updateData.status = status
      if (observations !== null && observations !== undefined)
        updateData.observations = observations

      // Update measurement if there's data to update
      if (Object.keys(updateData).length > 0) {
        await measurements.useCases.updateMeasurement.execute({
          measurementId,
          userId: String(profile.id),
          data: updateData,
        })
      }

      // Handle file attachments
      const attachments = formData.getAll('attachments[]')
      for (const attachment of attachments) {
        if (attachment instanceof Blob && attachment.size > 0) {
          const file = attachment as File
          await measurements.useCases.uploadAttachment.execute({
            measurementId,
            file: {
              name: file.name || 'attachment',
              type: file.type || 'application/octet-stream',
              size: file.size,
              arrayBuffer: () => file.arrayBuffer(),
            },
          })
        }
      }

      return { message: 'Medição atualizada com sucesso' }
    },
    {
      params: t.Object({ id: t.String() }),
      detail: {
        tags: ['Legacy - Mobile'],
        summary: 'Update measurement (legacy multipart)',
        description:
          'Legacy endpoint accepting multipart form-data for updating measurements and uploading attachments.',
      },
    }
  )
