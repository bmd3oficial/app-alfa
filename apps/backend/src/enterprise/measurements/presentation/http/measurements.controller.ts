import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { ValidationError } from '@/shared/errors/domain-error'
import { assertAuthenticatedUser } from '@/shared/infra/helpers/assert-authenticated-user'
import { extractFile, flexibleFileBody } from '@/shared/infra/helpers/flexible-file-body'
import { parseMeasurementFormData } from '@/shared/infra/helpers/parse-measurement-form-data'
import { toSnakeCaseKeys } from '@/shared/infra/helpers/to-snake-case-keys'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { errorPlugin } from '@/shared/infra/plugins/error.plugin'
import { measurementsPlugin } from '../../infrastructure/measurements.plugin'

/**
 * Valid measurement status values.
 */
const MEASUREMENT_STATUS_VALUES = ['Em Aberto', 'Aprovado', 'Rejeitado', 'Finalizado'] as const

/**
 * Maps legacy/frontend status values to the canonical status values used in the database.
 * The frontend (FastAPI-compatible) sends values like "Pendente", "Em Andamento", "Concluido"
 * which need to be translated to the new backend's status enum.
 */
const STATUS_MAP: Record<string, string> = {
  Pendente: 'Em Aberto',
  'Em Andamento': 'Em Aberto',
  Concluido: 'Finalizado',
  Concluído: 'Finalizado',
}

/**
 * Date format pattern for YYYY-MM-DD validation.
 */
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/**
 * Measurements HTTP controller.
 * Provides REST endpoints for measurement operations.
 */
export const measurementsController = new Elysia({ prefix: '/measurements' })
  .use(errorPlugin)
  .use(measurementsPlugin)
  .use(authPlugin)
  .use(permissionGuard)
  // Handle FormData for POST/PUT measurement routes (frontend sends snake_case FormData)
  .onParse({ as: 'local' }, async ({ request, contentType }) => {
    if (!contentType?.includes('multipart/form-data')) return

    // Only custom-parse main routes, not /attachments uploads (let Elysia handle t.File())
    const url = new URL(request.url)
    if (url.pathname.includes('/attachments')) return

    const formData = await request.formData() as unknown as FormData
    const { fields, files } = parseMeasurementFormData(formData)

    // Stash files on the request for the handler to pick up
    ;(request as unknown as Record<string, unknown>).__files = files

    return fields
  })
  // GET /measurements - List all measurements with filters
  .get(
    '/',
    async ({ measurements, query }) => {
      // Resolve aliases: skip → offset, startDate/date → contractDateFrom, endDate/date → contractDateTo
      const offset = query.offset ?? query.skip ?? 0
      const dateFrom = query.contractDateFrom ?? query.startDate ?? query.date
      const dateTo = query.contractDateTo ?? query.endDate ?? query.date

      // Map legacy/frontend status values to canonical values
      const status = query.status
        ? ((STATUS_MAP[query.status] ?? query.status) as (typeof MEASUREMENT_STATUS_VALUES)[number])
        : undefined

      const result = await measurements.useCases.listMeasurements.execute({
        limit: query.limit,
        offset,
        status,
        search: query.search,
        client: query.client,
        driver: query.driver,
        contractDateFrom: dateFrom,
        contractDateTo: dateTo,
      })

      return { success: true, data: toSnakeCaseKeys(result.measurements), total: result.total }
    },
    {
      requireAuth: true,
      requirePermission: ['view_measurements'],
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 10000 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        search: t.Optional(t.String()),
        status: t.Optional(t.String()),
        client: t.Optional(t.String()),
        driver: t.Optional(t.String()),
        contractDateFrom: t.Optional(t.String({ pattern: DATE_PATTERN.source })),
        contractDateTo: t.Optional(t.String({ pattern: DATE_PATTERN.source })),
        startDate: t.Optional(t.String({ pattern: DATE_PATTERN.source })),
        endDate: t.Optional(t.String({ pattern: DATE_PATTERN.source })),
        date: t.Optional(t.String({ pattern: DATE_PATTERN.source })),
      }),
      detail: {
        tags: ['Measurements'],
        summary: 'List all measurements',
        description:
          'Returns a paginated list of measurements with optional filters for status, client, driver, search, and date range. Accepts frontend aliases: skip (offset), startDate/endDate/date (contractDateFrom/contractDateTo), and legacy status values.',
      },
    }
  )
  // GET /measurements/by-driver/:driverId - Get measurements by driver
  .get(
    '/by-driver/:driverId',
    async ({ measurements, params, query }) => {
      const driverId = parseInt(params.driverId, 10)

      if (Number.isNaN(driverId) || driverId <= 0) {
        throw new ValidationError('Invalid driver ID: must be a positive integer', 'driverId')
      }

      const result = await measurements.useCases.listMeasurementsByDriver.execute({
        driverId,
        limit: query.limit,
        offset: query.offset,
      })

      return { success: true, data: toSnakeCaseKeys(result.measurements) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_measurements'],
      params: t.Object({
        driverId: t.String(),
      }),
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 10000 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
      }),
      detail: {
        tags: ['Measurements'],
        summary: 'Get measurements by driver ID',
        description: 'Returns all measurements for a specific driver with pagination.',
      },
    }
  )
  // GET /measurements/unique-drivers - Get unique drivers
  .get(
    '/unique-drivers',
    async ({ measurements }) => {
      const result = await measurements.useCases.listUniqueDrivers.execute()
      return { success: true, data: result.drivers }
    },
    {
      requireAuth: true,
      requirePermission: ['view_measurements'],
      detail: {
        tags: ['Measurements'],
        summary: 'Get unique drivers',
        description: 'Returns distinct driver names and IDs from measurements for dropdown lists.',
      },
    }
  )
  // GET /measurements/unique-plates - Get unique plates
  .get(
    '/unique-plates',
    async ({ measurements }) => {
      const result = await measurements.useCases.listUniquePlates.execute()
      return { success: true, data: result.plates }
    },
    {
      requireAuth: true,
      requirePermission: ['view_measurements'],
      detail: {
        tags: ['Measurements'],
        summary: 'Get unique plates',
        description: 'Returns distinct plate values from measurements for dropdown lists.',
      },
    }
  )
  // GET /measurements/unique-clients - Get unique clients
  .get(
    '/unique-clients',
    async ({ measurements }) => {
      const result = await measurements.useCases.listUniqueClients.execute()
      return { success: true, data: result.clients }
    },
    {
      requireAuth: true,
      requirePermission: ['view_measurements'],
      detail: {
        tags: ['Measurements'],
        summary: 'Get unique clients',
        description: 'Returns distinct client names from measurements for dropdown lists.',
      },
    }
  )
  // GET /measurements/contract-info/:contractId - Get contract info for measurement form
  .get(
    '/contract-info/:contractId',
    async ({ measurements, params }) => {
      const contractId = parseInt(params.contractId, 10)

      if (Number.isNaN(contractId) || contractId <= 0) {
        throw new ValidationError('Invalid contract ID: must be a positive integer', 'contractId')
      }

      const result = await measurements.useCases.getContractInfo.execute({ contractId })
      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_measurements'],
      params: t.Object({
        contractId: t.String(),
      }),
      detail: {
        tags: ['Measurements'],
        summary: 'Get contract info for measurement form',
        description:
          'Returns contract data including pricing info, total vs consumed quantity for the measurement form.',
      },
    }
  )
  // ===== ATTACHMENT ROUTES =====
  // Note: These routes MUST come before /:id to avoid being matched as a dynamic ID
  // GET /measurements/:id/attachments - List attachments
  .get(
    '/:id/attachments',
    async ({ measurements, params }) => {
      const measurementId = parseInt(params.id, 10)

      if (Number.isNaN(measurementId) || measurementId <= 0) {
        throw new ValidationError('Invalid measurement ID: must be a positive integer', 'id')
      }

      const result = await measurements.useCases.listAttachments.execute({ measurementId })
      return { success: true, data: toSnakeCaseKeys(result.attachments) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_measurements'],
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        tags: ['Measurements', 'Attachments'],
        summary: 'List measurement attachments',
        description: 'Returns all attachments for a measurement.',
      },
    }
  )
  // POST /measurements/:id/attachments - Upload attachment
  .post(
    '/:id/attachments',
    async ({ measurements, params, body }) => {
      const measurementId = parseInt(params.id, 10)

      if (Number.isNaN(measurementId) || measurementId <= 0) {
        throw new ValidationError('Invalid measurement ID: must be a positive integer', 'id')
      }

      const result = await measurements.useCases.uploadAttachment.execute({
        measurementId,
        file: extractFile(body),
      })

      return { success: true, data: toSnakeCaseKeys(result.attachment) }
    },
    {
      requireAuth: true,
      requirePermission: ['edit_measurements'],
      params: t.Object({
        id: t.String(),
      }),
      body: flexibleFileBody,
      detail: {
        tags: ['Measurements', 'Attachments'],
        summary: 'Upload measurement attachment',
        description:
          'Uploads an attachment for a measurement. Supported: images, PDF, Word, Excel. Max 10MB.',
      },
    }
  )
  // GET /measurements/:id/attachments/:attachmentId/download - Download attachment
  .get(
    '/:id/attachments/:attachmentId/download',
    async ({ measurements, params, set }) => {
      const measurementId = parseInt(params.id, 10)
      const attachmentId = parseInt(params.attachmentId, 10)

      if (Number.isNaN(measurementId) || measurementId <= 0) {
        throw new ValidationError('Invalid measurement ID: must be a positive integer', 'id')
      }

      if (Number.isNaN(attachmentId) || attachmentId <= 0) {
        throw new ValidationError(
          'Invalid attachment ID: must be a positive integer',
          'attachmentId'
        )
      }

      const result = await measurements.useCases.getAttachment.execute({
        measurementId,
        attachmentId,
      })

      // Set response headers for file download
      set.headers['Content-Type'] = result.attachment.contentType ?? 'application/octet-stream'
      set.headers['Content-Disposition'] =
        `attachment; filename="${result.attachment.originalFilename}"`
      set.headers['Content-Length'] = String(result.fileBuffer.length)

      return result.fileBuffer
    },
    {
      requireAuth: true,
      requirePermission: ['view_measurements'],
      params: t.Object({
        id: t.String(),
        attachmentId: t.String(),
      }),
      detail: {
        tags: ['Measurements', 'Attachments'],
        summary: 'Download measurement attachment',
        description: 'Downloads an attachment file.',
      },
    }
  )
  // DELETE /measurements/:id/attachments/:attachmentId - Delete attachment
  .delete(
    '/:id/attachments/:attachmentId',
    async ({ measurements, params }) => {
      const measurementId = parseInt(params.id, 10)
      const attachmentId = parseInt(params.attachmentId, 10)

      if (Number.isNaN(measurementId) || measurementId <= 0) {
        throw new ValidationError('Invalid measurement ID: must be a positive integer', 'id')
      }

      if (Number.isNaN(attachmentId) || attachmentId <= 0) {
        throw new ValidationError(
          'Invalid attachment ID: must be a positive integer',
          'attachmentId'
        )
      }

      await measurements.useCases.deleteAttachment.execute({
        measurementId,
        attachmentId,
      })

      return { success: true, message: 'Attachment deleted successfully' }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_measurements'],
      params: t.Object({
        id: t.String(),
        attachmentId: t.String(),
      }),
      detail: {
        tags: ['Measurements', 'Attachments'],
        summary: 'Delete measurement attachment',
        description: 'Deletes an attachment from a measurement.',
      },
    }
  )
  // ===== END ATTACHMENT ROUTES =====
  // GET /measurements/:id - Get a single measurement by ID
  .get(
    '/:id',
    async ({ measurements, params, query }) => {
      const measurementId = parseInt(params.id, 10)

      // Validate measurement ID
      if (Number.isNaN(measurementId) || measurementId <= 0) {
        throw new ValidationError('Invalid measurement ID: must be a positive integer', 'id')
      }

      const includeRelations = query.include === 'relations'

      const result = await measurements.useCases.getMeasurement.execute({
        measurementId,
        includeRelations,
      })

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_measurements'],
      params: t.Object({
        id: t.String(),
      }),
      query: t.Object({
        include: t.Optional(t.Literal('relations')),
      }),
      detail: {
        tags: ['Measurements'],
        summary: 'Get measurement by ID',
        description:
          'Returns a single measurement by ID. Use ?include=relations to include contract and attachments.',
      },
    }
  )
  // POST /measurements - Create a new measurement
  // Accepts JSON (camelCase) or FormData (snake_case, converted by onParse hook)
  .post(
    '/',
    async ({ measurements, body, user, request }) => {
      assertAuthenticatedUser(user)
      const result = await measurements.useCases.createMeasurement.execute({
        contractId: body.contractId,
        userId: user.id,
        driverId: body.driverId,
        client: body.client,
        driver: body.driver,
        plate: body.plate,
        contractDate: body.contractDate,
        time: body.time,
        ticket: body.ticket,
        netWeight: body.netWeight,
        finalDisposition: body.finalDisposition,
        tipoMedicao: body.tipoMedicao,
        kmInicial: body.kmInicial,
        kmFinal: body.kmFinal,
        custoViagem: body.custoViagem,
        observations: body.observations,
      })

      // Upload files that came embedded in FormData (frontend sends attachments alongside fields)
      const files = ((request as unknown as Record<string, unknown>).__files ?? []) as File[]
      for (const file of files) {
        await measurements.useCases.uploadAttachment.execute({
          measurementId: result.id,
          file,
        })
      }

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['create_measurements'],
      body: t.Object({
        contractId: t.Numeric({ minimum: 1 }),
        driverId: t.Optional(t.Nullable(t.Union([t.Number(), t.Numeric()]))),
        client: t.String({ minLength: 1 }),
        driver: t.String({ minLength: 1 }),
        plate: t.String({ minLength: 1 }),
        contractDate: t.String({ pattern: DATE_PATTERN.source }),
        time: t.Optional(t.Nullable(t.String())),
        ticket: t.Optional(t.Nullable(t.String())),
        netWeight: t.Optional(t.Nullable(t.String())),
        finalDisposition: t.Optional(t.Nullable(t.String())),
        tipoMedicao: t.Optional(t.Nullable(t.String())),
        kmInicial: t.Optional(t.Nullable(t.String())),
        kmFinal: t.Optional(t.Nullable(t.String())),
        custoViagem: t.Optional(t.Nullable(t.String())),
        observations: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Measurements'],
        summary: 'Create a new measurement',
        description:
          'Creates a new measurement. Accepts JSON (camelCase) or FormData (snake_case with optional file attachments). Amounts are calculated based on the contract type.',
      },
    }
  )
  // PUT /measurements/:id - Update a measurement
  // Accepts JSON (camelCase) or FormData (snake_case, converted by onParse hook)
  .put(
    '/:id',
    async ({ measurements, params, body, user, request }) => {
      const measurementId = parseInt(params.id, 10)

      // Validate measurement ID
      if (Number.isNaN(measurementId) || measurementId <= 0) {
        throw new ValidationError('Invalid measurement ID: must be a positive integer', 'id')
      }

      assertAuthenticatedUser(user)
      const result = await measurements.useCases.updateMeasurement.execute({
        measurementId,
        userId: user.id,
        data: {
          contractId: body.contractId,
          driverId: body.driverId,
          client: body.client,
          driver: body.driver,
          plate: body.plate,
          contractDate: body.contractDate,
          time: body.time,
          ticket: body.ticket,
          netWeight: body.netWeight,
          finalDisposition: body.finalDisposition,
          tipoMedicao: body.tipoMedicao,
          kmInicial: body.kmInicial,
          kmFinal: body.kmFinal,
          custoViagem: body.custoViagem,
          observations: body.observations,
          status: body.status,
        },
      })

      // Upload files that came embedded in FormData (frontend sends attachments alongside fields)
      const files = ((request as unknown as Record<string, unknown>).__files ?? []) as File[]
      for (const file of files) {
        await measurements.useCases.uploadAttachment.execute({
          measurementId: result.id,
          file,
        })
      }

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['edit_measurements'],
      params: t.Object({
        id: t.String(),
      }),
      body: t.Object({
        contractId: t.Optional(t.Numeric({ minimum: 1 })),
        driverId: t.Optional(t.Nullable(t.Union([t.Number(), t.Numeric()]))),
        client: t.Optional(t.String({ minLength: 1 })),
        driver: t.Optional(t.String({ minLength: 1 })),
        plate: t.Optional(t.String({ minLength: 1 })),
        contractDate: t.Optional(t.String({ pattern: DATE_PATTERN.source })),
        time: t.Optional(t.Nullable(t.String())),
        ticket: t.Optional(t.Nullable(t.String())),
        netWeight: t.Optional(t.Nullable(t.String())),
        finalDisposition: t.Optional(t.Nullable(t.String())),
        tipoMedicao: t.Optional(t.Nullable(t.String())),
        kmInicial: t.Optional(t.Nullable(t.String())),
        kmFinal: t.Optional(t.Nullable(t.String())),
        custoViagem: t.Optional(t.Nullable(t.String())),
        observations: t.Optional(t.Nullable(t.String())),
        status: t.Optional(t.Union(MEASUREMENT_STATUS_VALUES.map((s) => t.Literal(s)))),
      }),
      detail: {
        tags: ['Measurements'],
        summary: 'Update a measurement',
        description:
          'Updates an existing measurement. Accepts JSON (camelCase) or FormData (snake_case with optional file attachments). Amounts are recalculated if relevant fields change.',
      },
    }
  )
  // DELETE /measurements/bulk - Bulk delete measurements
  // Note: This route must come BEFORE /:id to avoid matching "bulk" as an id
  .delete(
    '/bulk',
    async ({ measurements, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await measurements.useCases.bulkDeleteMeasurements.execute({
        measurementIds: body.ids,
        userId: user.id,
      })

      return {
        success: true,
        data: {
          deleted_ids: result.deletedIds,
          deleted_count: result.deletedCount,
        },
      }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_measurements'],
      body: t.Object({
        ids: t.Array(t.Number({ minimum: 1 }), { minItems: 1, maxItems: 100 }),
      }),
      detail: {
        tags: ['Measurements'],
        summary: 'Bulk delete measurements',
        description:
          'Deletes multiple measurements in a single transaction. Maximum 100 measurements per request.',
      },
    }
  )
  // DELETE /measurements/:id - Delete a measurement
  .delete(
    '/:id',
    async ({ measurements, params, user }) => {
      const measurementId = parseInt(params.id, 10)

      // Validate measurement ID
      if (Number.isNaN(measurementId) || measurementId <= 0) {
        throw new ValidationError('Invalid measurement ID: must be a positive integer', 'id')
      }

      assertAuthenticatedUser(user)
      await measurements.useCases.deleteMeasurement.execute({
        measurementId,
        userId: user.id,
      })

      return { success: true, message: 'Measurement deleted successfully' }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_measurements'],
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        tags: ['Measurements'],
        summary: 'Delete a measurement',
        description: 'Deletes a measurement and updates the associated contract consumed quantity.',
      },
    }
  )
