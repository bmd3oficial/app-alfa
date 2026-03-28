import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { assertAuthenticatedUser } from '@/shared/infra/helpers/assert-authenticated-user'
import { extractFile, flexibleFileBody } from '@/shared/infra/helpers/flexible-file-body'
import { toSnakeCaseKeys } from '@/shared/infra/helpers/to-snake-case-keys'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { CONTRACT_STATUSES } from '../../domain/contract.entity'
import { contractsPlugin } from '../../infrastructure/contracts.plugin'

/**
 * Contract status enum schema - derived from CONTRACT_STATUSES constant.
 * Single source of truth in contract.entity.ts.
 */
const ContractStatusSchema = t.Union(CONTRACT_STATUSES.map((status) => t.Literal(status)))

/**
 * Unit type schema - shared between create and update endpoints.
 */
const UnitTypeSchema = t.Union([t.Literal('TONELADA'), t.Literal('FIXO'), t.Literal('VIAGEM')])

/**
 * Date schema - accepts both string and Date for flexibility.
 */
const DateSchema = t.Union([t.String(), t.Date()])

/**
 * Creates the base contract fields schema.
 * Returns a fresh object each time to avoid TypeBox caching issues.
 */
function createBaseContractFields() {
  return {
    contractNumber: t.Optional(t.Nullable(t.String())),
    description: t.Optional(t.Nullable(t.String())),
    contractType: t.Optional(t.Nullable(t.String())),
    contractValue: t.Optional(t.Nullable(t.String())),
    monthlyValue: t.Optional(t.Nullable(t.String())),
    unitType: t.Optional(t.Nullable(UnitTypeSchema)),
    totalQuantity: t.Optional(t.Nullable(t.String())),
    unitPrice: t.Optional(t.Nullable(t.String())),
    pricePerTon: t.Optional(t.Nullable(t.String())),
    issRate: t.Optional(t.Nullable(t.String())),
    irRate: t.Optional(t.Nullable(t.String())),
    localColeta: t.Optional(t.Nullable(t.String())),
    valorDisposicao: t.Optional(t.Nullable(t.String())),
    valorCobrado: t.Optional(t.Nullable(t.String())),
    valorViagem: t.Optional(t.Nullable(t.String())),
    valorKmRodado: t.Optional(t.Nullable(t.String())),
    aliquota: t.Optional(t.Nullable(t.String())),
    signingDate: t.Optional(t.Nullable(DateSchema)),
    status: t.Optional(ContractStatusSchema),
    paymentTerms: t.Optional(t.Nullable(t.String())),
    deliveryTerms: t.Optional(t.Nullable(t.String())),
    billingFrequency: t.Optional(t.Nullable(t.String())),
    observations: t.Optional(t.Nullable(t.String())),
    contractConditions: t.Optional(t.Nullable(t.String())),
    renewalTerms: t.Optional(t.Nullable(t.String())),
    alertDaysBeforeExpiry: t.Optional(t.Nullable(t.Number())),
    autoRenewal: t.Optional(t.Nullable(t.Boolean())),
    renewalPeriodMonths: t.Optional(t.Nullable(t.Number())),
  }
}

/**
 * Schema for creating a contract.
 * Required fields: title, clientId, startDate, endDate
 */
const CreateContractBodySchema = t.Object({
  title: t.String({ minLength: 1 }),
  clientId: t.Number(),
  startDate: DateSchema,
  endDate: DateSchema,
  ...createBaseContractFields(),
})

/**
 * Schema for updating a contract.
 * All fields are optional.
 */
const UpdateContractBodySchema = t.Object({
  title: t.Optional(t.String({ minLength: 1 })),
  clientId: t.Optional(t.Number()),
  startDate: t.Optional(DateSchema),
  endDate: t.Optional(DateSchema),
  ...createBaseContractFields(),
})

export const contractsController = new Elysia({ prefix: '/contracts' })
  .use(contractsPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  // GET /contracts - List all contracts
  .get(
    '/',
    async ({ contracts, query }) => {
      const result = await contracts.useCases.listContracts.execute({
        limit: query.limit,
        offset: query.offset ?? query.skip ?? 0,
        search: query.search,
        status: query.status,
        clientId: query.clientId,
      })

      const items = result.contracts.map((c: Record<string, unknown>) => {
        const snake = toSnakeCaseKeys(c) as Record<string, unknown>
        const client = snake.client as { razao_social?: string } | null
        snake.client_name = client?.razao_social ?? null
        return snake
      })

      return { success: true, data: { items, total: result.total } }
    },
    {
      requireAuth: true,
      requirePermission: ['view_contracts'],
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 10000 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        search: t.Optional(t.String()),
        status: t.Optional(ContractStatusSchema),
        clientId: t.Optional(t.Numeric()),
      }),
      detail: {
        tags: ['Contracts'],
        summary: 'List all contracts',
        description:
          'Returns a paginated list of contracts with optional search and filters. Includes client information.',
      },
    }
  )

  // GET /contracts/simple - List contracts for dropdown
  .get(
    '/simple',
    async ({ contracts }) => {
      const result = await contracts.useCases.listContractsSimple.execute()

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_contracts'],
      detail: {
        tags: ['Contracts'],
        summary: 'List contracts (simplified)',
        description: 'Returns a simplified list of contracts for dropdown/select components',
      },
    }
  )

  // GET /contracts/summary - Get contract statistics
  .get(
    '/summary',
    async ({ contracts }) => {
      const result = await contracts.useCases.getContractsSummary.execute()

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_contracts'],
      detail: {
        tags: ['Contracts'],
        summary: 'Get contracts summary',
        description:
          'Returns statistical summary of all contracts (totals by status, quantities, values)',
      },
    }
  )

  // GET /contracts/expiring - Get contracts near expiration
  .get(
    '/expiring',
    async ({ contracts, query }) => {
      const result = await contracts.useCases.getExpiringContracts.execute({
        daysThreshold: query.days,
      })

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_contracts'],
      query: t.Object({
        days: t.Optional(t.Numeric({ minimum: 1, maximum: 365, default: 30 })),
      }),
      detail: {
        tags: ['Contracts'],
        summary: 'Get expiring contracts',
        description:
          'Returns active contracts that will expire within the specified number of days',
      },
    }
  )

  // GET /contracts/:id/attachments - List attachments
  .get(
    '/:id/attachments',
    async ({ contracts, params }) => {
      const result = await contracts.useCases.listContractAttachments.execute({
        contractId: Number(params.id),
      })

      return { success: true, data: result.attachments, total: result.total }
    },
    {
      requireAuth: true,
      requirePermission: ['view_contracts'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Contract Attachments'],
        summary: 'List attachments for a contract',
        description: 'Returns all attachments associated with the specified contract',
      },
    }
  )

  // POST /contracts/:id/attachments - Upload attachment
  .post(
    '/:id/attachments',
    async ({ contracts, params, body }) => {
      const result = await contracts.useCases.uploadContractAttachment.execute({
        contractId: Number(params.id),
        file: extractFile(body),
        description: body.description,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_contracts'],
      params: t.Object({
        id: t.Numeric(),
      }),
      body: flexibleFileBody,
      detail: {
        tags: ['Contract Attachments'],
        summary: 'Upload an attachment for a contract',
        description: 'Uploads a file attachment (max 10MB) to the specified contract',
      },
    }
  )

  // GET /contracts/:id/attachments/:attachmentId - Download attachment
  .get(
    '/:id/attachments/:attachmentId',
    async ({ contracts, params, set }) => {
      const result = await contracts.useCases.downloadContractAttachment.execute({
        contractId: Number(params.id),
        attachmentId: Number(params.attachmentId),
      })

      set.headers['Content-Type'] = result.mimeType
      set.headers['Content-Disposition'] = `attachment; filename="${result.filename}"`

      return result.data
    },
    {
      requireAuth: true,
      requirePermission: ['view_contracts'],
      params: t.Object({
        id: t.Numeric(),
        attachmentId: t.Numeric(),
      }),
      detail: {
        tags: ['Contract Attachments'],
        summary: 'Download an attachment',
        description: 'Downloads the specified attachment file from the contract',
      },
    }
  )

  // DELETE /contracts/:id/attachments/:attachmentId - Delete attachment
  .delete(
    '/:id/attachments/:attachmentId',
    async ({ contracts, params }) => {
      await contracts.useCases.deleteContractAttachment.execute({
        contractId: Number(params.id),
        attachmentId: Number(params.attachmentId),
      })

      return { success: true, message: 'Attachment deleted successfully' }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_contracts'],
      params: t.Object({
        id: t.Numeric(),
        attachmentId: t.Numeric(),
      }),
      detail: {
        tags: ['Contract Attachments'],
        summary: 'Delete an attachment',
        description: 'Deletes the specified attachment from the contract',
      },
    }
  )

  // GET /contracts/:id - Get contract by ID
  .get(
    '/:id',
    async ({ contracts, params }) => {
      const result = await contracts.useCases.getContract.execute({
        contractId: Number(params.id),
      })

      const snake = toSnakeCaseKeys(result) as Record<string, unknown>
      const client = snake.client as { razao_social?: string } | null
      snake.client_name = client?.razao_social ?? null

      return { success: true, data: snake }
    },
    {
      requireAuth: true,
      requirePermission: ['view_contracts'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Contracts'],
        summary: 'Get contract by ID',
        description: 'Returns a single contract with client information',
      },
    }
  )

  // POST /contracts - Create contract
  .post(
    '/',
    async ({ contracts, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await contracts.useCases.createContract.execute({
        ...body,
        userId: user.id,
      })

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['create_contracts'],
      body: CreateContractBodySchema,
      detail: {
        tags: ['Contracts'],
        summary: 'Create a new contract',
        description:
          'Creates a new contract. unitType must be TONELADA, FIXO, or VIAGEM. endDate must be after startDate.',
      },
    }
  )

  // PATCH /contracts/:id - Update contract
  .patch(
    '/:id',
    async ({ contracts, params, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await contracts.useCases.updateContract.execute({
        contractId: Number(params.id),
        data: body,
        userId: user.id,
      })

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['update_contracts'],
      params: t.Object({
        id: t.Numeric(),
      }),
      body: UpdateContractBodySchema,
      detail: {
        tags: ['Contracts'],
        summary: 'Update a contract',
        description:
          'Updates contract data. Note: consumed_quantity cannot be edited directly (calculated from measurements).',
      },
    }
  )

  // DELETE /contracts/:id - Delete contract
  .delete(
    '/:id',
    async ({ contracts, params, user }) => {
      assertAuthenticatedUser(user)
      const result = await contracts.useCases.deleteContract.execute({
        contractId: Number(params.id),
        userId: user.id,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_contracts'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Contracts'],
        summary: 'Delete a contract',
        description:
          'Deletes a contract. Associated measurements are NOT deleted (they will have contract_id set to null).',
      },
    }
  )
