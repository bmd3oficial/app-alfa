import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { extractFile, flexibleFileBody } from '@/shared/infra/helpers/flexible-file-body'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { clientsPlugin } from '../../infrastructure/clients.plugin'
import {
  type LegacyCreateClientPayload,
  type LegacyUpdateClientPayload,
  toCreateClientUseCaseInput,
  toInternalCreateClientInput,
  toInternalUpdateClientInput,
  toLegacyClientPayload,
  toUpdateClientUseCaseData,
} from './clients-compat.mapper'

export const clientsController = new Elysia({ prefix: '/clients' })
  .use(clientsPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/',
    async ({ clients, query }) => {
      const result = await clients.useCases.listClients.execute({
        limit: query.limit,
        offset: query.offset ?? query.skip ?? 0,
        search: query.search,
        status: query.status,
      })

      return { success: true, data: result.clients.map(toLegacyClientPayload), total: result.total }
    },
    {
      requireAuth: true,
      requirePermission: ['view_clients'],
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 10000 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        search: t.Optional(t.String()),
        status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
      }),
      detail: {
        tags: ['Clients'],
        summary: 'List all clients',
        description: 'Returns a paginated list of clients with optional search and status filter',
      },
    }
  )

  .get(
    '/cnpj/:cnpj',
    async ({ clients, params }) => {
      const result = await clients.useCases.getClientByTaxId.execute({ taxId: params.cnpj })

      return { success: true, data: toLegacyClientPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_clients'],
      params: t.Object({
        cnpj: t.String(),
      }),
      detail: {
        tags: ['Clients'],
        summary: 'Get client by CNPJ',
        description: 'Returns a single client by their CNPJ',
      },
    }
  )

  .get(
    '/:id/stats',
    async ({ clients, params }) => {
      const result = await clients.useCases.getClientStats.execute({
        clientId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_clients'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Clients'],
        summary: 'Get client statistics',
        description:
          'Returns contract statistics for a client (total contracts, active contracts, quantities)',
      },
    }
  )

  .get(
    '/:id/contracts',
    async ({ clients, params }) => {
      const result = await clients.useCases.listClientContracts.execute({
        clientId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_clients'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Clients'],
        summary: 'List client contracts',
        description: 'Returns all contracts associated with a specific client',
      },
    }
  )

  .get(
    '/:id/attachments',
    async ({ clients, params }) => {
      const result = await clients.useCases.listClientAttachments.execute({
        clientId: Number(params.id),
      })

      return { success: true, data: result.attachments, total: result.total }
    },
    {
      requireAuth: true,
      requirePermission: ['view_clients'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Client Attachments'],
        summary: 'List attachments for a client',
        description: 'Returns all attachments associated with the specified client',
      },
    }
  )

  .post(
    '/:id/attachments',
    async ({ clients, params, body }) => {
      const result = await clients.useCases.uploadClientAttachment.execute({
        clientId: Number(params.id),
        file: extractFile(body),
        description: body.description,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_clients'],
      params: t.Object({
        id: t.Numeric(),
      }),
      body: flexibleFileBody,
      detail: {
        tags: ['Client Attachments'],
        summary: 'Upload an attachment for a client',
        description: 'Uploads a file attachment to the specified client',
      },
    }
  )

  .get(
    '/:id/attachments/:aid',
    async ({ clients, params, set }) => {
      const result = await clients.useCases.downloadClientAttachment.execute({
        clientId: Number(params.id),
        attachmentId: Number(params.aid),
      })

      set.headers['Content-Type'] = result.mimeType
      set.headers['Content-Disposition'] = `attachment; filename="${result.filename}"`

      return result.data
    },
    {
      requireAuth: true,
      requirePermission: ['view_clients'],
      params: t.Object({
        id: t.Numeric(),
        aid: t.Numeric(),
      }),
      detail: {
        tags: ['Client Attachments'],
        summary: 'Download an attachment',
        description: 'Downloads the specified attachment file from the client',
      },
    }
  )

  .delete(
    '/:id/attachments/:aid',
    async ({ clients, params }) => {
      await clients.useCases.deleteClientAttachment.execute({
        clientId: Number(params.id),
        attachmentId: Number(params.aid),
      })

      return { success: true, message: 'Attachment deleted successfully' }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_clients'],
      params: t.Object({
        id: t.Numeric(),
        aid: t.Numeric(),
      }),
      detail: {
        tags: ['Client Attachments'],
        summary: 'Delete an attachment',
        description: 'Deletes the specified attachment from the client',
      },
    }
  )

  .get(
    '/:id',
    async ({ clients, params }) => {
      const result = await clients.useCases.getClient.execute({
        clientId: Number(params.id),
      })

      return { success: true, data: toLegacyClientPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_clients'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Clients'],
        summary: 'Get client by ID',
        description: 'Returns a single client by their ID',
      },
    }
  )

  .post(
    '/',
    async ({ clients, body }) => {
      const normalizedInput = toInternalCreateClientInput(body as LegacyCreateClientPayload)
      const result = await clients.useCases.createClient.execute(
        toCreateClientUseCaseInput(normalizedInput)
      )

      return { success: true, data: toLegacyClientPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['create_clients'],
      body: t.Object({
        razao_social: t.Optional(t.Nullable(t.String())),
        cnpj: t.Optional(t.Nullable(t.String())),
        inscricao_estadual: t.Optional(t.Nullable(t.String())),
        endereco: t.Optional(t.Nullable(t.String())),
        numero: t.Optional(t.Nullable(t.String())),
        bairro: t.Optional(t.Nullable(t.String())),
        cidade: t.Optional(t.Nullable(t.String())),
        estado: t.Optional(t.Nullable(t.String())),
        cep: t.Optional(t.Nullable(t.String())),
        email: t.Optional(t.Nullable(t.String())),
        telefone: t.Optional(t.Nullable(t.String())),
        observacoes: t.Optional(t.Nullable(t.String())),
        status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
      }),
      detail: {
        tags: ['Clients'],
        summary: 'Create a new client',
        description: 'Creates a new client with the provided data. CNPJ is validated if provided.',
      },
    }
  )

  .patch(
    '/:id',
    async ({ clients, params, body }) => {
      const normalizedData = toInternalUpdateClientInput(body as LegacyUpdateClientPayload)
      const result = await clients.useCases.updateClient.execute({
        clientId: Number(params.id),
        data: toUpdateClientUseCaseData(normalizedData),
      })

      return { success: true, data: toLegacyClientPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['update_clients'],
      params: t.Object({
        id: t.Numeric(),
      }),
      body: t.Object({
        razao_social: t.Optional(t.Nullable(t.String())),
        cnpj: t.Optional(t.Nullable(t.String())),
        inscricao_estadual: t.Optional(t.Nullable(t.String())),
        endereco: t.Optional(t.Nullable(t.String())),
        numero: t.Optional(t.Nullable(t.String())),
        bairro: t.Optional(t.Nullable(t.String())),
        cidade: t.Optional(t.Nullable(t.String())),
        estado: t.Optional(t.Nullable(t.String())),
        cep: t.Optional(t.Nullable(t.String())),
        email: t.Optional(t.Nullable(t.String())),
        telefone: t.Optional(t.Nullable(t.String())),
        observacoes: t.Optional(t.Nullable(t.String())),
        status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
      }),
      detail: {
        tags: ['Clients'],
        summary: 'Update a client',
        description: 'Updates client data with the provided fields. CNPJ is validated if changed.',
      },
    }
  )

  .delete(
    '/:id',
    async ({ clients, params }) => {
      const result = await clients.useCases.deleteClient.execute({
        clientId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_clients'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Clients'],
        summary: 'Delete a client (soft delete)',
        description: 'Sets the client status to Inativo (soft delete) to preserve data integrity',
      },
    }
  )
