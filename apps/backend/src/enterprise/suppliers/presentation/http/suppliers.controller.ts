import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { extractFile, flexibleFileBody } from '@/shared/infra/helpers/flexible-file-body'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import { suppliersPlugin } from '../../infrastructure/suppliers.plugin'
import {
  type LegacyCreateSupplierPayload,
  type LegacyListSuppliersQuery,
  type LegacyUpdateSupplierPayload,
  toCreateSupplierUseCaseInput,
  toInternalCreateSupplierInput,
  toInternalListSuppliersInput,
  toInternalUpdateSupplierInput,
  toLegacySupplierPayload,
  toListSuppliersUseCaseInput,
  toUpdateSupplierUseCaseData,
} from './suppliers-compat.mapper'

export const suppliersController = new Elysia({ prefix: '/suppliers' })
  .use(suppliersPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/',
    async ({ suppliers, query }) => {
      const normalizedQuery = toInternalListSuppliersInput(query as LegacyListSuppliersQuery)
      const result = await suppliers.useCases.listSuppliers.execute(
        toListSuppliersUseCaseInput(normalizedQuery)
      )

      return {
        success: true,
        data: result.suppliers.map(toLegacySupplierPayload),
        total: result.total,
      }
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 10000 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        search: t.Optional(t.String()),
        status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
        categoria: t.Optional(t.String()),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'List all suppliers',
        description:
          'Returns a paginated list of suppliers with optional search, status and category filters',
      },
    }
  )

  .get(
    '/document/:document',
    async ({ suppliers, params }) => {
      const result = await suppliers.useCases.getSupplierByDocument.execute({
        document: params.document,
      })

      return { success: true, data: toLegacySupplierPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      params: t.Object({
        document: t.String(),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'Get supplier by document',
        description: 'Returns a single supplier by their CPF or CNPJ',
      },
    }
  )

  .get(
    '/:id/stats',
    async ({ suppliers, params }) => {
      const result = await suppliers.useCases.getSupplierStats.execute({
        supplierId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'Get supplier statistics',
        description: 'Returns contract and account statistics for a supplier',
      },
    }
  )

  .get(
    '/:id/transactions',
    async ({ suppliers, params }) => {
      const result = await suppliers.useCases.listSupplierTransactions.execute({
        supplierId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'List supplier transactions',
        description: 'Returns all financial transactions (accounts) associated with a supplier',
      },
    }
  )

  .patch(
    '/:id/toggle-active',
    async ({ suppliers, params }) => {
      const result = await suppliers.useCases.toggleSupplierActive.execute({
        supplierId: Number(params.id),
      })

      return { success: true, data: toLegacySupplierPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['update_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'Toggle supplier active status',
        description: 'Toggles the supplier status between Ativo and Inativo',
      },
    }
  )

  .get(
    '/:id',
    async ({ suppliers, params }) => {
      const result = await suppliers.useCases.getSupplier.execute({
        supplierId: Number(params.id),
      })

      return { success: true, data: toLegacySupplierPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'Get supplier by ID',
        description: 'Returns a single supplier by their ID',
      },
    }
  )

  .post(
    '/',
    async ({ suppliers, body }) => {
      const normalizedInput = toInternalCreateSupplierInput(body as LegacyCreateSupplierPayload)
      const result = await suppliers.useCases.createSupplier.execute(
        toCreateSupplierUseCaseInput(normalizedInput)
      )

      return { success: true, data: toLegacySupplierPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['create_suppliers'],
      body: t.Object({
        tipo_pessoa: t.Optional(t.Nullable(t.Union([t.Literal('Juridica'), t.Literal('Fisica')]))),
        razao_social: t.Optional(t.Nullable(t.String())),
        nome_fantasia: t.Optional(t.Nullable(t.String())),
        documento: t.Optional(t.Nullable(t.String())),
        inscricao_estadual: t.Optional(t.Nullable(t.String())),
        inscricao_municipal: t.Optional(t.Nullable(t.String())),
        endereco: t.Optional(t.Nullable(t.String())),
        numero: t.Optional(t.Nullable(t.String())),
        complemento: t.Optional(t.Nullable(t.String())),
        bairro: t.Optional(t.Nullable(t.String())),
        cidade: t.Optional(t.Nullable(t.String())),
        estado: t.Optional(t.Nullable(t.String())),
        cep: t.Optional(t.Nullable(t.String())),
        email: t.Optional(t.Nullable(t.String())),
        telefone: t.Optional(t.Nullable(t.String())),
        celular: t.Optional(t.Nullable(t.String())),
        contato_responsavel: t.Optional(t.Nullable(t.String())),
        banco: t.Optional(t.Nullable(t.String())),
        agencia: t.Optional(t.Nullable(t.String())),
        conta: t.Optional(t.Nullable(t.String())),
        tipo_conta: t.Optional(t.Nullable(t.Union([t.Literal('Corrente'), t.Literal('Poupanca')]))),
        pix: t.Optional(t.Nullable(t.String())),
        categoria: t.Optional(t.Nullable(t.String())),
        observacoes: t.Optional(t.Nullable(t.String())),
        status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'Create a new supplier',
        description:
          'Creates a new supplier with the provided data. CPF/CNPJ is validated if provided.',
      },
    }
  )

  .patch(
    '/:id',
    async ({ suppliers, params, body }) => {
      const normalizedData = toInternalUpdateSupplierInput(body as LegacyUpdateSupplierPayload)
      const result = await suppliers.useCases.updateSupplier.execute({
        supplierId: Number(params.id),
        data: toUpdateSupplierUseCaseData(normalizedData),
      })

      return { success: true, data: toLegacySupplierPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['update_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      body: t.Object({
        tipo_pessoa: t.Optional(t.Nullable(t.Union([t.Literal('Juridica'), t.Literal('Fisica')]))),
        razao_social: t.Optional(t.Nullable(t.String())),
        nome_fantasia: t.Optional(t.Nullable(t.String())),
        documento: t.Optional(t.Nullable(t.String())),
        inscricao_estadual: t.Optional(t.Nullable(t.String())),
        inscricao_municipal: t.Optional(t.Nullable(t.String())),
        endereco: t.Optional(t.Nullable(t.String())),
        numero: t.Optional(t.Nullable(t.String())),
        complemento: t.Optional(t.Nullable(t.String())),
        bairro: t.Optional(t.Nullable(t.String())),
        cidade: t.Optional(t.Nullable(t.String())),
        estado: t.Optional(t.Nullable(t.String())),
        cep: t.Optional(t.Nullable(t.String())),
        email: t.Optional(t.Nullable(t.String())),
        telefone: t.Optional(t.Nullable(t.String())),
        celular: t.Optional(t.Nullable(t.String())),
        contato_responsavel: t.Optional(t.Nullable(t.String())),
        banco: t.Optional(t.Nullable(t.String())),
        agencia: t.Optional(t.Nullable(t.String())),
        conta: t.Optional(t.Nullable(t.String())),
        tipo_conta: t.Optional(t.Nullable(t.Union([t.Literal('Corrente'), t.Literal('Poupanca')]))),
        pix: t.Optional(t.Nullable(t.String())),
        categoria: t.Optional(t.Nullable(t.String())),
        observacoes: t.Optional(t.Nullable(t.String())),
        status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'Update a supplier',
        description:
          'Updates supplier data with the provided fields. CPF/CNPJ is validated if changed.',
      },
    }
  )

  .put(
    '/:id',
    async ({ suppliers, params, body }) => {
      const normalizedData = toInternalUpdateSupplierInput(body as LegacyUpdateSupplierPayload)
      const result = await suppliers.useCases.updateSupplier.execute({
        supplierId: Number(params.id),
        data: toUpdateSupplierUseCaseData(normalizedData),
      })

      return { success: true, data: toLegacySupplierPayload(result) }
    },
    {
      requireAuth: true,
      requirePermission: ['update_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      body: t.Object({
        tipo_pessoa: t.Optional(t.Nullable(t.Union([t.Literal('Juridica'), t.Literal('Fisica')]))),
        razao_social: t.Optional(t.Nullable(t.String())),
        nome_fantasia: t.Optional(t.Nullable(t.String())),
        documento: t.Optional(t.Nullable(t.String())),
        inscricao_estadual: t.Optional(t.Nullable(t.String())),
        inscricao_municipal: t.Optional(t.Nullable(t.String())),
        endereco: t.Optional(t.Nullable(t.String())),
        numero: t.Optional(t.Nullable(t.String())),
        complemento: t.Optional(t.Nullable(t.String())),
        bairro: t.Optional(t.Nullable(t.String())),
        cidade: t.Optional(t.Nullable(t.String())),
        estado: t.Optional(t.Nullable(t.String())),
        cep: t.Optional(t.Nullable(t.String())),
        email: t.Optional(t.Nullable(t.String())),
        telefone: t.Optional(t.Nullable(t.String())),
        celular: t.Optional(t.Nullable(t.String())),
        contato_responsavel: t.Optional(t.Nullable(t.String())),
        banco: t.Optional(t.Nullable(t.String())),
        agencia: t.Optional(t.Nullable(t.String())),
        conta: t.Optional(t.Nullable(t.String())),
        tipo_conta: t.Optional(t.Nullable(t.Union([t.Literal('Corrente'), t.Literal('Poupanca')]))),
        pix: t.Optional(t.Nullable(t.String())),
        categoria: t.Optional(t.Nullable(t.String())),
        observacoes: t.Optional(t.Nullable(t.String())),
        status: t.Optional(t.Union([t.Literal('Ativo'), t.Literal('Inativo')])),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'Update a supplier (PUT alias)',
        description:
          'Updates supplier data with the provided fields. CPF/CNPJ is validated if changed. Alias for PATCH /:id.',
      },
    }
  )

  .delete(
    '/:id',
    async ({ suppliers, params }) => {
      const result = await suppliers.useCases.deleteSupplier.execute({
        supplierId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Suppliers'],
        summary: 'Delete a supplier (soft delete)',
        description: 'Sets the supplier status to Inativo (soft delete) to preserve data integrity',
      },
    }
  )

  .get(
    '/:id/contracts',
    async ({ suppliers, params, query }) => {
      const result = await suppliers.useCases.listSupplierContracts.execute({
        supplierId: Number(params.id),
        status: query.status,
        limit: query.limit,
        offset: query.offset ?? query.skip ?? 0,
      })

      return { success: true, data: result.contracts, total: result.total }
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      query: t.Object({
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 10000 })),
        offset: t.Optional(t.Numeric({ minimum: 0 })),
        skip: t.Optional(t.Numeric({ minimum: 0 })),
        status: t.Optional(
          t.Union([
            t.Literal('Ativo'),
            t.Literal('Inativo'),
            t.Literal('Suspenso'),
            t.Literal('Encerrado'),
          ])
        ),
      }),
      detail: {
        tags: ['Supplier Contracts'],
        summary: 'List contracts for a supplier',
        description: 'Returns a paginated list of contracts for the specified supplier',
      },
    }
  )

  .post(
    '/:id/contracts',
    async ({ suppliers, params, body }) => {
      const result = await suppliers.useCases.createSupplierContract.execute({
        supplierId: Number(params.id),
        ...body,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      body: t.Object({
        contractNumber: t.Optional(t.Nullable(t.String())),
        title: t.String({ minLength: 1 }),
        description: t.Optional(t.Nullable(t.String())),
        contractType: t.Optional(t.Nullable(t.String())),
        contractValue: t.Optional(t.Nullable(t.String())),
        monthlyValue: t.Optional(t.Nullable(t.String())),
        unitType: t.Optional(t.Nullable(t.String())),
        totalQuantity: t.Optional(t.Nullable(t.String())),
        startDate: t.Union([t.String(), t.Date()]),
        endDate: t.Union([t.String(), t.Date()]),
        status: t.Optional(
          t.Union([
            t.Literal('Ativo'),
            t.Literal('Inativo'),
            t.Literal('Suspenso'),
            t.Literal('Encerrado'),
          ])
        ),
        paymentTerms: t.Optional(t.Nullable(t.String())),
        deliveryTerms: t.Optional(t.Nullable(t.String())),
        observations: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Supplier Contracts'],
        summary: 'Create a contract for a supplier',
        description: 'Creates a new contract for the specified supplier',
      },
    }
  )

  .get(
    '/:id/attachments',
    async ({ suppliers, params }) => {
      const result = await suppliers.useCases.listSupplierAttachments.execute({
        supplierId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Supplier Attachments'],
        summary: 'List attachments for a supplier',
        description: 'Returns all attachments associated with the specified supplier',
      },
    }
  )

  .post(
    '/:id/attachments',
    async ({ suppliers, params, body }) => {
      const result = await suppliers.useCases.uploadSupplierAttachment.execute({
        supplierId: Number(params.id),
        file: extractFile(body),
        description: body.description,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['create_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      body: flexibleFileBody,
      detail: {
        tags: ['Supplier Attachments'],
        summary: 'Upload an attachment for a supplier',
        description: 'Uploads a file attachment to the specified supplier',
      },
    }
  )

  .get(
    '/:id/attachments/:aid',
    async ({ suppliers, params, set }) => {
      const result = await suppliers.useCases.downloadSupplierAttachment.execute({
        supplierId: Number(params.id),
        attachmentId: Number(params.aid),
      })

      set.headers['Content-Type'] = result.mimeType
      set.headers['Content-Disposition'] = `attachment; filename="${result.filename}"`

      return result.data
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      params: t.Object({
        id: t.Numeric(),
        aid: t.Numeric(),
      }),
      detail: {
        tags: ['Supplier Attachments'],
        summary: 'Download an attachment',
        description: 'Downloads the specified attachment file from the supplier',
      },
    }
  )

  .delete(
    '/:id/attachments/:aid',
    async ({ suppliers, params }) => {
      await suppliers.useCases.deleteSupplierAttachment.execute({
        supplierId: Number(params.id),
        attachmentId: Number(params.aid),
      })

      return { success: true, message: 'Attachment deleted successfully' }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_suppliers'],
      params: t.Object({
        id: t.Numeric(),
        aid: t.Numeric(),
      }),
      detail: {
        tags: ['Supplier Attachments'],
        summary: 'Delete an attachment',
        description: 'Deletes the specified attachment from the supplier',
      },
    }
  )

export const supplierCategoriesController = new Elysia({ prefix: '/supplier-categories' })
  .use(suppliersPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/',
    async ({ suppliers }) => {
      const result = await suppliers.useCases.listSupplierCategories.execute()

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      detail: {
        tags: ['Supplier Categories'],
        summary: 'List supplier categories',
        description: 'Returns a list of distinct supplier categories with counts',
      },
    }
  )

export const supplierContractsController = new Elysia({ prefix: '/supplier-contracts' })
  .use(suppliersPlugin)
  .use(authPlugin)
  .use(permissionGuard)

  .get(
    '/:id',
    async ({ suppliers, params }) => {
      const result = await suppliers.useCases.getSupplierContract.execute({
        contractId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['view_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Supplier Contracts'],
        summary: 'Get contract by ID',
        description: 'Returns a single supplier contract by its ID',
      },
    }
  )

  .put(
    '/:id',
    async ({ suppliers, params, body }) => {
      const result = await suppliers.useCases.updateSupplierContract.execute({
        contractId: Number(params.id),
        data: body,
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['update_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      body: t.Object({
        contractNumber: t.Optional(t.Nullable(t.String())),
        title: t.Optional(t.String({ minLength: 1 })),
        description: t.Optional(t.Nullable(t.String())),
        contractType: t.Optional(t.Nullable(t.String())),
        contractValue: t.Optional(t.Nullable(t.String())),
        monthlyValue: t.Optional(t.Nullable(t.String())),
        unitType: t.Optional(t.Nullable(t.String())),
        totalQuantity: t.Optional(t.Nullable(t.String())),
        consumedQuantity: t.Optional(t.Nullable(t.String())),
        startDate: t.Optional(t.Union([t.String(), t.Date()])),
        endDate: t.Optional(t.Union([t.String(), t.Date()])),
        status: t.Optional(
          t.Union([
            t.Literal('Ativo'),
            t.Literal('Inativo'),
            t.Literal('Suspenso'),
            t.Literal('Encerrado'),
          ])
        ),
        progressPercentage: t.Optional(t.Nullable(t.Number())),
        paymentTerms: t.Optional(t.Nullable(t.String())),
        deliveryTerms: t.Optional(t.Nullable(t.String())),
        observations: t.Optional(t.Nullable(t.String())),
      }),
      detail: {
        tags: ['Supplier Contracts'],
        summary: 'Update a contract',
        description: 'Updates a supplier contract with the provided data',
      },
    }
  )

  .delete(
    '/:id',
    async ({ suppliers, params }) => {
      const result = await suppliers.useCases.deleteSupplierContract.execute({
        contractId: Number(params.id),
      })

      return { success: true, data: result }
    },
    {
      requireAuth: true,
      requirePermission: ['delete_suppliers'],
      params: t.Object({
        id: t.Numeric(),
      }),
      detail: {
        tags: ['Supplier Contracts'],
        summary: 'Delete a contract',
        description: 'Deletes a supplier contract by its ID',
      },
    }
  )
