import { sql } from 'drizzle-orm'
import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { INCIDENT_STATUS } from '@/shared/domain/value-objects/incident-status'
import { assertAuthenticatedUser } from '@/shared/infra/helpers/assert-authenticated-user'
import { toSnakeCaseKeys } from '@/shared/infra/helpers/to-snake-case-keys'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import type { CreateIncidentInput, UpdateIncidentInput } from '../../domain/incident.entity'
import { incidentsPlugin } from '../../infrastructure/incidents.plugin'

/**
 * Maps snake_case body from frontend to camelCase CreateIncidentInput.
 */
function toCreateIncidentInput(body: Record<string, unknown>, userId: string): CreateIncidentInput & { userId: string } {
  return {
    incidentType: body.incident_type as string,
    customIncidentType: (body.custom_incident_type as string | null) ?? null,
    driver: body.driver as string,
    location: body.location as string,
    cidade: (body.cidade as string | null) ?? null,
    cep: (body.cep as string | null) ?? null,
    estado: (body.estado as string | null) ?? null,
    date: body.date as string,
    time: body.time as string,
    status: body.status as CreateIncidentInput['status'],
    description: (body.description as string | null) ?? null,
    value: (body.value as string | null) ?? null,
    userId,
  }
}

/**
 * Maps snake_case body from frontend to camelCase UpdateIncidentInput.
 */
function toUpdateIncidentInput(body: Record<string, unknown>): UpdateIncidentInput {
  return {
    incidentType: body.incident_type as string | undefined,
    customIncidentType: body.custom_incident_type as string | null | undefined,
    driver: body.driver as string | undefined,
    location: body.location as string | undefined,
    cidade: body.cidade as string | null | undefined,
    cep: body.cep as string | null | undefined,
    estado: body.estado as string | null | undefined,
    date: body.date as string | undefined,
    time: body.time as string | undefined,
    status: body.status as UpdateIncidentInput['status'],
    description: body.description as string | null | undefined,
    value: body.value as string | null | undefined,
  }
}

export const incidentsController = new Elysia({ prefix: '/ocorrencias' })
  .use(incidentsPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  // GET /ocorrencias - List all incidents
  .get(
    '/',
    async ({ incidents, query }) => {
      const result = await incidents.useCases.listIncidents.execute({
        limit: query.limit,
        offset: query.skip,
        search: query.search,
      })

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      query: t.Object({
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
        search: t.Optional(t.String()),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'List all incidents',
        description: 'Returns a list of incidents with optional search and pagination',
      },
    }
  )

  // GET /ocorrencias/listar - Legacy alias for listing
  .get(
    '/listar',
    async ({ incidents, query }) => {
      const result = await incidents.useCases.listIncidents.execute({
        limit: query.limit,
        offset: query.skip,
        search: query.search,
      })

      return toSnakeCaseKeys(result)
    },
    {
      requireAuth: true,
      query: t.Object({
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
        search: t.Optional(t.String()),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'List incidents (legacy)',
        description: 'Legacy endpoint - returns incidents array directly',
      },
    }
  )

  // POST /ocorrencias - Create incident
  .post(
    '/',
    async ({ incidents, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await incidents.useCases.createIncident.execute(
        toCreateIncidentInput(body as Record<string, unknown>, user.id)
      )

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      body: t.Object({
        incident_type: t.String({ minLength: 1 }),
        custom_incident_type: t.Optional(t.Nullable(t.String())),
        driver: t.String({ minLength: 1 }),
        location: t.String({ minLength: 1 }),
        cidade: t.Optional(t.Nullable(t.String())),
        cep: t.Optional(t.Nullable(t.String())),
        estado: t.Optional(t.Nullable(t.String())),
        date: t.String({ minLength: 1 }),
        time: t.String({ minLength: 1 }),
        status: t.Optional(t.Enum(INCIDENT_STATUS)),
        description: t.Optional(t.Nullable(t.String())),
        value: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'Create a new incident',
        description:
          'Creates a new incident. If value > 0, automatically creates a finance account.',
      },
    }
  )

  // POST /ocorrencias/criar - Legacy alias for create
  .post(
    '/criar',
    async ({ incidents, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await incidents.useCases.createIncident.execute(
        toCreateIncidentInput(body as Record<string, unknown>, user.id)
      )

      return toSnakeCaseKeys(result)
    },
    {
      requireAuth: true,
      body: t.Object({
        incident_type: t.String({ minLength: 1 }),
        custom_incident_type: t.Optional(t.Nullable(t.String())),
        driver: t.String({ minLength: 1 }),
        location: t.String({ minLength: 1 }),
        cidade: t.Optional(t.Nullable(t.String())),
        cep: t.Optional(t.Nullable(t.String())),
        estado: t.Optional(t.Nullable(t.String())),
        date: t.String({ minLength: 1 }),
        time: t.String({ minLength: 1 }),
        status: t.Optional(t.Enum(INCIDENT_STATUS)),
        description: t.Optional(t.Nullable(t.String())),
        value: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'Create incident (legacy)',
        description: 'Legacy endpoint - returns incident directly',
      },
    }
  )

  // POST /ocorrencias/bulk-delete - Bulk delete incidents
  .post(
    '/bulk-delete',
    async ({ incidents, body }) => {
      const result = await incidents.useCases.bulkDeleteIncidents.execute({
        incidentIds: body,
      })

      return { message: `${result.deletedCount} ocorrencias deletadas com sucesso` }
    },
    {
      requireAuth: true,
      body: t.Array(t.Numeric()),
      detail: {
        tags: ['Incidents'],
        summary: 'Bulk delete incidents',
        description: 'Deletes multiple incidents by their IDs',
      },
    }
  )

  // GET /ocorrencias/obter/:id - Legacy get by ID
  .get(
    '/obter/:id',
    async ({ incidents, params }) => {
      const result = await incidents.useCases.getIncident.execute({
        incidentId: params.id,
      })

      return toSnakeCaseKeys(result)
    },
    {
      requireAuth: true,
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'Get incident (legacy)',
        description: 'Legacy endpoint - returns incident directly',
      },
    }
  )

  // PUT /ocorrencias/editar/:id - Legacy update
  .put(
    '/editar/:id',
    async ({ incidents, params, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await incidents.useCases.updateIncident.execute({
        incidentId: params.id,
        data: toUpdateIncidentInput(body as Record<string, unknown>),
        userId: user.id,
      })

      return toSnakeCaseKeys(result)
    },
    {
      requireAuth: true,
      params: t.Object({
        id: t.Numeric(),
      }),
      body: t.Object({
        incident_type: t.Optional(t.String()),
        custom_incident_type: t.Optional(t.Nullable(t.String())),
        driver: t.Optional(t.String()),
        location: t.Optional(t.String()),
        cidade: t.Optional(t.Nullable(t.String())),
        cep: t.Optional(t.Nullable(t.String())),
        estado: t.Optional(t.Nullable(t.String())),
        date: t.Optional(t.String()),
        time: t.Optional(t.String()),
        status: t.Optional(t.Enum(INCIDENT_STATUS)),
        description: t.Optional(t.Nullable(t.String())),
        value: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'Update incident (legacy)',
        description: 'Legacy endpoint - returns updated incident directly',
      },
    }
  )

  // DELETE /ocorrencias/deletar/:id - Legacy delete
  .delete(
    '/deletar/:id',
    async ({ incidents, params, user }) => {
      assertAuthenticatedUser(user)
      await incidents.useCases.deleteIncident.execute({
        incidentId: params.id,
        userId: user.id,
      })

      return { message: 'Ocorrencia deletada com sucesso' }
    },
    {
      requireAuth: true,
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'Delete incident (legacy)',
        description: 'Legacy endpoint - deletes incident by ID',
      },
    }
  )

  // GET /ocorrencias/:id - Get incident by ID
  .get(
    '/:id',
    async ({ incidents, params }) => {
      const result = await incidents.useCases.getIncident.execute({
        incidentId: params.id,
      })

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'Get incident by ID',
        description: 'Returns a single incident by its ID',
      },
    }
  )

  // PUT /ocorrencias/:id - Update incident
  .put(
    '/:id',
    async ({ incidents, params, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await incidents.useCases.updateIncident.execute({
        incidentId: params.id,
        data: toUpdateIncidentInput(body as Record<string, unknown>),
        userId: user.id,
      })

      return { success: true, data: toSnakeCaseKeys(result) }
    },
    {
      requireAuth: true,
      params: t.Object({
        id: t.Numeric(),
      }),
      body: t.Object({
        incident_type: t.Optional(t.String()),
        custom_incident_type: t.Optional(t.Nullable(t.String())),
        driver: t.Optional(t.String()),
        location: t.Optional(t.String()),
        cidade: t.Optional(t.Nullable(t.String())),
        cep: t.Optional(t.Nullable(t.String())),
        estado: t.Optional(t.Nullable(t.String())),
        date: t.Optional(t.String()),
        time: t.Optional(t.String()),
        status: t.Optional(t.Enum(INCIDENT_STATUS)),
        description: t.Optional(t.Nullable(t.String())),
        value: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'Update an incident',
        description: 'Updates an incident with the provided fields',
      },
    }
  )

  // DELETE /ocorrencias/:id - Delete incident
  .delete(
    '/:id',
    async ({ incidents, params, user }) => {
      assertAuthenticatedUser(user)
      await incidents.useCases.deleteIncident.execute({
        incidentId: params.id,
        userId: user.id,
      })

      return { success: true, message: 'Ocorrencia deletada com sucesso' }
    },
    {
      requireAuth: true,
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Incidents'],
        summary: 'Delete an incident',
        description: 'Deletes an incident by its ID',
      },
    }
  )

  // =====================================
  // HEALTH CHECK
  // =====================================

  .get(
    '/health',
    async ({ db }) => {
      const checks: Record<string, string> = {}
      let status: 'ok' | 'error' = 'ok'

      try {
        const result = await db.execute(sql`
          SELECT
            (SELECT count(*) FROM incidents) AS incidents_count
        `)
        const row = result[0] as Record<string, unknown> | undefined
        checks.database = 'ok'
        checks.incidents = String(row?.incidents_count ?? 0)
      } catch {
        checks.database = 'error'
        status = 'error'
      }

      return {
        status,
        service: 'incidents',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        tables: checks,
      }
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Incidents - Health'],
        summary: 'Incidents BC health check',
        description:
          'Returns health status of the Incidents bounded context including database connectivity',
      },
    }
  )
