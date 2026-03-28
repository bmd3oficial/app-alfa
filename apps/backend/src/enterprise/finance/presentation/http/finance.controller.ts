import { sql } from 'drizzle-orm'
import { Elysia, t } from 'elysia'
import { permissionGuard } from '@/auth/infra/guards/permission.guard'
import { assertAuthenticatedUser } from '@/shared/infra/helpers/assert-authenticated-user'
import { extractFile, flexibleFileBody } from '@/shared/infra/helpers/flexible-file-body'
import { authPlugin } from '@/shared/infra/plugins/auth.plugin'
import type { AccountStatus, AccountType } from '../../domain/account.entity'
import { financePlugin } from '../../infrastructure/finance.plugin'

// =====================================
// Shared schemas for reuse across aliases
// =====================================

const catalogListQuery = t.Object({
  active_only: t.Optional(t.BooleanString()),
  skip: t.Optional(t.Numeric({ minimum: 0 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
})

const idParam = t.Object({ id: t.Numeric() })

const categoryBody = t.Object({
  name: t.String({ minLength: 1 }),
  description: t.Optional(t.Nullable(t.String())),
  isActive: t.Optional(t.Boolean()),
  color: t.Optional(t.Nullable(t.String())),
})

const categoryUpdateBody = t.Object({
  name: t.Optional(t.String()),
  description: t.Optional(t.Nullable(t.String())),
  isActive: t.Optional(t.Boolean()),
  color: t.Optional(t.Nullable(t.String())),
})

const costCenterBody = t.Object({
  code: t.String({ minLength: 1 }),
  name: t.String({ minLength: 1 }),
  description: t.Optional(t.Nullable(t.String())),
  isActive: t.Optional(t.Boolean()),
  budget: t.Optional(t.Nullable(t.String())),
  manager: t.Optional(t.Nullable(t.String())),
})

const costCenterUpdateBody = t.Object({
  code: t.Optional(t.String()),
  name: t.Optional(t.String()),
  description: t.Optional(t.Nullable(t.String())),
  isActive: t.Optional(t.Boolean()),
  budget: t.Optional(t.Nullable(t.String())),
  manager: t.Optional(t.Nullable(t.String())),
})

const bankAccountBody = t.Object({
  bankName: t.String({ minLength: 1 }),
  bankImage: t.Optional(t.Nullable(t.String())),
  accountNumber: t.String({ minLength: 1 }),
  agency: t.String({ minLength: 1 }),
  accountType: t.String({ minLength: 1 }),
  description: t.Optional(t.Nullable(t.String())),
  isActive: t.Optional(t.Boolean()),
})

const bankAccountUpdateBody = t.Object({
  bankName: t.Optional(t.String()),
  bankImage: t.Optional(t.Nullable(t.String())),
  accountNumber: t.Optional(t.String()),
  agency: t.Optional(t.String()),
  accountType: t.Optional(t.String()),
  description: t.Optional(t.Nullable(t.String())),
  isActive: t.Optional(t.Boolean()),
})

const bankAccountListQuery = t.Object({
  active_only: t.Optional(t.BooleanString()),
  search: t.Optional(t.String()),
  skip: t.Optional(t.Numeric({ minimum: 0 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
})

const accountListQuery = t.Object({
  account_type: t.Optional(t.String()),
  status: t.Optional(t.String()),
  search: t.Optional(t.String()),
  provider: t.Optional(t.String()),
  payment_method: t.Optional(t.String()),
  cost_center: t.Optional(t.String()),
  start_date: t.Optional(t.String()),
  end_date: t.Optional(t.String()),
  from: t.Optional(t.String()),
  to: t.Optional(t.String()),
  skip: t.Optional(t.Numeric({ minimum: 0 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
})

const createAccountBody = t.Object({
  transactionType: t.String({ minLength: 1 }),
  responsible: t.String({ minLength: 1 }),
  value: t.String(),
  dueDate: t.String(),
  provider: t.String({ minLength: 1 }),
  accountType: t.Union([t.Literal('pagar'), t.Literal('receber')]),
  status: t.Optional(t.String()),
  paymentDate: t.Optional(t.Nullable(t.String())),
  paymentAccount: t.Optional(t.Nullable(t.String())),
  interest: t.Optional(t.Nullable(t.String())),
  fine: t.Optional(t.Nullable(t.String())),
  discount: t.Optional(t.Nullable(t.String())),
  amountPaid: t.Optional(t.Nullable(t.String())),
  description: t.Optional(t.Nullable(t.String())),
  paymentMethod: t.Optional(t.Nullable(t.String())),
  referenceNumber: t.Optional(t.Nullable(t.String())),
  category: t.Optional(t.Nullable(t.String())),
  costCenter: t.Optional(t.Nullable(t.String())),
  installments: t.Optional(t.Nullable(t.String())),
})

const updateAccountBody = t.Object({
  transactionType: t.Optional(t.String()),
  responsible: t.Optional(t.String()),
  value: t.Optional(t.String()),
  dueDate: t.Optional(t.String()),
  provider: t.Optional(t.String()),
  accountType: t.Optional(t.Union([t.Literal('pagar'), t.Literal('receber')])),
  status: t.Optional(t.String()),
  paymentDate: t.Optional(t.Nullable(t.String())),
  paymentAccount: t.Optional(t.Nullable(t.String())),
  interest: t.Optional(t.Nullable(t.String())),
  fine: t.Optional(t.Nullable(t.String())),
  discount: t.Optional(t.Nullable(t.String())),
  amountPaid: t.Optional(t.Nullable(t.String())),
  description: t.Optional(t.Nullable(t.String())),
  paymentMethod: t.Optional(t.Nullable(t.String())),
  referenceNumber: t.Optional(t.Nullable(t.String())),
  category: t.Optional(t.Nullable(t.String())),
  costCenter: t.Optional(t.Nullable(t.String())),
  installments: t.Optional(t.Nullable(t.String())),
})

export const financeController = new Elysia({ prefix: '/financeiro' })
  .use(financePlugin)
  .use(authPlugin)
  .use(permissionGuard)

  // =====================================
  // ACCOUNTS
  // =====================================

  .get(
    '/contas',
    async ({ finance, query }) => {
      const result = await finance.useCases.listAccounts.execute({
        accountType: query.account_type as AccountType | undefined,
        status: query.status as AccountStatus | undefined,
        search: query.search,
        provider: query.provider,
        paymentMethod: query.payment_method,
        costCenter: query.cost_center,
        startDate: query.start_date || query.from,
        endDate: query.end_date || query.to,
        skip: query.skip,
        limit: query.limit,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: accountListQuery,
      detail: {
        tags: ['Finance'],
        summary: 'List accounts with optional filters',
      },
    }
  )

  .get(
    '/contas/vencidas',
    async ({ finance, query }) => {
      const result = await finance.useCases.getOverdueAccounts.execute({
        accountType: query.account_type as AccountType | undefined,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: t.Object({
        account_type: t.Optional(t.String()),
      }),
      detail: {
        tags: ['Finance'],
        summary: 'Get overdue accounts',
      },
    }
  )

  .get(
    '/contas/status/:status',
    async ({ finance, params, query }) => {
      const result = await finance.useCases.getAccountsByStatus.execute({
        status: params.status as AccountStatus,
        accountType: query.account_type as AccountType | undefined,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: t.Object({
        status: t.String(),
      }),
      query: t.Object({
        account_type: t.Optional(t.String()),
      }),
      detail: {
        tags: ['Finance'],
        summary: 'Get accounts by status',
      },
    }
  )

  .get(
    '/contas/:id',
    async ({ finance, params }) => {
      const result = await finance.useCases.getAccount.execute({
        accountId: params.id,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance'],
        summary: 'Get account by ID',
      },
    }
  )

  .post(
    '/contas',
    async ({ finance, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await finance.useCases.createAccount.execute({
        ...body,
        userId: user.id,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      body: createAccountBody,
      detail: {
        tags: ['Finance'],
        summary: 'Create a new account',
      },
    }
  )

  .put(
    '/contas/:id',
    async ({ finance, params, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await finance.useCases.updateAccount.execute({
        accountId: params.id,
        data: {
          ...body,
          status: body.status as AccountStatus | undefined,
        },
        userId: user.id,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      body: updateAccountBody,
      detail: {
        tags: ['Finance'],
        summary: 'Update an account',
      },
    }
  )

  .delete(
    '/contas/:id',
    async ({ finance, params, user }) => {
      assertAuthenticatedUser(user)
      await finance.useCases.deleteAccount.execute({
        accountId: params.id,
        userId: user.id,
      })

      return { success: true as const, message: 'Account deleted successfully' }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance'],
        summary: 'Delete an account',
      },
    }
  )

  .patch(
    '/contas/:id/pagar',
    async ({ finance, params, user }) => {
      assertAuthenticatedUser(user)
      const result = await finance.useCases.markAccountAsPaid.execute({
        accountId: params.id,
        userId: user.id,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance'],
        summary: 'Mark account as paid',
      },
    }
  )

  .post(
    '/contas/bulk-action',
    async ({ finance, body, user }) => {
      assertAuthenticatedUser(user)
      const result = await finance.useCases.bulkActionAccounts.execute({
        action: body.action,
        accountIds: body.account_ids,
        userId: user.id,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      body: t.Object({
        action: t.String(),
        account_ids: t.Array(t.Number()),
      }),
      detail: {
        tags: ['Finance'],
        summary: 'Bulk action on accounts (mark_paid, delete, generate_ticket)',
      },
    }
  )

  .post(
    '/contas/:id/ticket',
    async ({ finance, params, user }) => {
      assertAuthenticatedUser(user)
      const result = await finance.useCases.generateTicket.execute({
        accountId: params.id,
        generatedBy: user.name,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance'],
        summary: 'Generate ticket for an account',
      },
    }
  )

  // =====================================
  // FINANCIAL SUMMARY
  // =====================================

  .get(
    '/resumo',
    async ({ finance, query }) => {
      const result = await finance.useCases.getFinancialSummary.execute({
        accountType: query.account_type as AccountType | undefined,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: t.Object({
        account_type: t.Optional(t.String()),
      }),
      detail: {
        tags: ['Finance'],
        summary: 'Get financial summary',
      },
    }
  )

  // Alias: /summary -> /resumo
  .get(
    '/summary',
    async ({ finance, query }) => {
      const result = await finance.useCases.getFinancialSummary.execute({
        accountType: query.account_type as AccountType | undefined,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: t.Object({
        account_type: t.Optional(t.String()),
      }),
      detail: {
        tags: ['Finance'],
        summary: 'Get financial summary (alias for /resumo)',
      },
    }
  )

  // =====================================
  // ATTACHMENTS
  // =====================================

  .get(
    '/contas/:id/attachments',
    async ({ finance, params }) => {
      const result = await finance.useCases.listAccountAttachments.execute({
        accountId: params.id,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance'],
        summary: 'List attachments for an account',
      },
    }
  )

  .post(
    '/contas/:id/attachments',
    async ({ finance, params, body }) => {
      const result = await finance.useCases.uploadAccountAttachment.execute({
        accountId: params.id,
        file: extractFile(body),
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      body: flexibleFileBody,
      detail: {
        tags: ['Finance'],
        summary: 'Upload attachment for an account',
      },
    }
  )

  .delete(
    '/contas/:id/attachments/:attachmentId',
    async ({ finance, params }) => {
      const { filePath } = await finance.useCases.deleteAccountAttachment.execute({
        accountId: params.id,
        attachmentId: params.attachmentId,
      })

      // Try to delete file from disk
      try {
        const { unlink } = await import('node:fs/promises')
        await unlink(filePath)
      } catch {
        // Continue even if file deletion fails
      }

      return { success: true as const, message: 'Attachment deleted successfully' }
    },
    {
      requireAuth: true,
      params: t.Object({
        id: t.Numeric(),
        attachmentId: t.Numeric(),
      }),
      detail: {
        tags: ['Finance'],
        summary: 'Delete an attachment',
      },
    }
  )

  // =====================================
  // FILE UPLOAD (general)
  // =====================================

  .post(
    '/upload',
    async ({ finance, fileStorage, body, query }) => {
      const file = extractFile(body)
      const accountId = query.account_id

      if (accountId) {
        // Upload as account attachment (delegated to use case + FileStoragePort)
        const result = await finance.useCases.uploadAccountAttachment.execute({
          accountId,
          file,
        })

        return { success: true as const, data: result }
      }

      // General file upload via FileStoragePort
      const uploadResult = await fileStorage.upload(file, 'temp')

      return {
        success: true as const,
        data: {
          message: 'File uploaded successfully',
          filename: uploadResult.filename,
          original_filename: uploadResult.originalFilename,
          file_path: uploadResult.filePath,
          file_size: uploadResult.fileSize,
        },
      }
    },
    {
      requireAuth: true,
      body: flexibleFileBody,
      query: t.Object({
        account_id: t.Optional(t.Numeric()),
      }),
      detail: {
        tags: ['Finance'],
        summary: 'Upload a single file',
      },
    }
  )

  .post(
    '/upload-multiple',
    async ({ finance, fileStorage, body, query }) => {
      const files = body.files
      const accountId = query.account_id
      const uploadedFiles = []

      for (const file of files) {
        try {
          if (accountId) {
            // Upload as account attachment (delegated to use case + FileStoragePort)
            const attachment = await finance.useCases.uploadAccountAttachment.execute({
              accountId,
              file,
            })

            uploadedFiles.push({
              filename: attachment.filename,
              original_filename: attachment.originalFilename,
              file_size: attachment.fileSize,
              attachment_id: attachment.id,
            })
          } else {
            // General file upload via FileStoragePort
            const uploadResult = await fileStorage.upload(file, 'temp')

            uploadedFiles.push({
              filename: uploadResult.filename,
              original_filename: uploadResult.originalFilename,
              file_path: uploadResult.filePath,
              file_size: uploadResult.fileSize,
            })
          }
        } catch (error) {
          console.error(`Error uploading file ${(file as File).name}:`, error)
        }
      }

      return {
        success: true as const,
        data: {
          message: `${uploadedFiles.length} files uploaded successfully`,
          files: uploadedFiles,
        },
      }
    },
    {
      requireAuth: true,
      body: t.Object({
        files: t.Files(),
      }),
      query: t.Object({
        account_id: t.Optional(t.Numeric()),
      }),
      detail: {
        tags: ['Finance'],
        summary: 'Upload multiple files',
      },
    }
  )

  // =====================================
  // CATEGORIES (Portuguese: /categorias)
  // =====================================

  .get(
    '/categorias',
    async ({ finance, query }) => {
      const result = await finance.useCases.listCategories.execute({
        activeOnly: query.active_only,
        skip: query.skip,
        limit: query.limit,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: catalogListQuery,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'List account categories',
      },
    }
  )

  .get(
    '/categorias/:id',
    async ({ finance, params }) => {
      const result = await finance.useCases.getCategory.execute(params.id)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'Get category by ID',
      },
    }
  )

  .post(
    '/categorias',
    async ({ finance, body }) => {
      const result = await finance.useCases.createCategory.execute(body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      body: categoryBody,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'Create a category',
      },
    }
  )

  .put(
    '/categorias/:id',
    async ({ finance, params, body }) => {
      const result = await finance.useCases.updateCategory.execute(params.id, body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      body: categoryUpdateBody,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'Update a category',
      },
    }
  )

  .delete(
    '/categorias/:id',
    async ({ finance, params }) => {
      await finance.useCases.deleteCategory.execute(params.id)
      return { success: true as const, message: 'Category deleted successfully' }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'Delete a category',
      },
    }
  )

  // =====================================
  // CATEGORIES ALIAS (English: /transaction-types)
  // =====================================

  .get(
    '/transaction-types',
    async ({ finance, query }) => {
      const result = await finance.useCases.listCategories.execute({
        activeOnly: query.active_only,
        skip: query.skip,
        limit: query.limit,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: catalogListQuery,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'List account categories (alias for /categorias)',
      },
    }
  )

  .get(
    '/transaction-types/:id',
    async ({ finance, params }) => {
      const result = await finance.useCases.getCategory.execute(params.id)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'Get category by ID (alias for /categorias/:id)',
      },
    }
  )

  .post(
    '/transaction-types',
    async ({ finance, body }) => {
      const result = await finance.useCases.createCategory.execute(body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      body: categoryBody,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'Create a category (alias for /categorias)',
      },
    }
  )

  .put(
    '/transaction-types/:id',
    async ({ finance, params, body }) => {
      const result = await finance.useCases.updateCategory.execute(params.id, body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      body: categoryUpdateBody,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'Update a category (alias for /categorias/:id)',
      },
    }
  )

  .delete(
    '/transaction-types/:id',
    async ({ finance, params }) => {
      await finance.useCases.deleteCategory.execute(params.id)
      return { success: true as const, message: 'Category deleted successfully' }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Categories'],
        summary: 'Delete a category (alias for /categorias/:id)',
      },
    }
  )

  // =====================================
  // COST CENTERS (Portuguese: /centros-custo)
  // =====================================

  .get(
    '/centros-custo',
    async ({ finance, query }) => {
      const result = await finance.useCases.listCostCenters.execute({
        activeOnly: query.active_only,
        skip: query.skip,
        limit: query.limit,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: catalogListQuery,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'List cost centers',
      },
    }
  )

  .get(
    '/centros-custo/:id',
    async ({ finance, params }) => {
      const result = await finance.useCases.getCostCenter.execute(params.id)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'Get cost center by ID',
      },
    }
  )

  .post(
    '/centros-custo',
    async ({ finance, body }) => {
      const result = await finance.useCases.createCostCenter.execute(body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      body: costCenterBody,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'Create a cost center',
      },
    }
  )

  .put(
    '/centros-custo/:id',
    async ({ finance, params, body }) => {
      const result = await finance.useCases.updateCostCenter.execute(params.id, body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      body: costCenterUpdateBody,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'Update a cost center',
      },
    }
  )

  .delete(
    '/centros-custo/:id',
    async ({ finance, params }) => {
      await finance.useCases.deleteCostCenter.execute(params.id)
      return { success: true as const, message: 'Cost center deleted successfully' }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'Delete a cost center',
      },
    }
  )

  // =====================================
  // COST CENTERS ALIAS (English: /cost-centers)
  // =====================================

  .get(
    '/cost-centers',
    async ({ finance, query }) => {
      const result = await finance.useCases.listCostCenters.execute({
        activeOnly: query.active_only,
        skip: query.skip,
        limit: query.limit,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: catalogListQuery,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'List cost centers (alias for /centros-custo)',
      },
    }
  )

  .get(
    '/cost-centers/:id',
    async ({ finance, params }) => {
      const result = await finance.useCases.getCostCenter.execute(params.id)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'Get cost center by ID (alias for /centros-custo/:id)',
      },
    }
  )

  .post(
    '/cost-centers',
    async ({ finance, body }) => {
      const result = await finance.useCases.createCostCenter.execute(body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      body: costCenterBody,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'Create a cost center (alias for /centros-custo)',
      },
    }
  )

  .put(
    '/cost-centers/:id',
    async ({ finance, params, body }) => {
      const result = await finance.useCases.updateCostCenter.execute(params.id, body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      body: costCenterUpdateBody,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'Update a cost center (alias for /centros-custo/:id)',
      },
    }
  )

  .delete(
    '/cost-centers/:id',
    async ({ finance, params }) => {
      await finance.useCases.deleteCostCenter.execute(params.id)
      return { success: true as const, message: 'Cost center deleted successfully' }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Cost Centers'],
        summary: 'Delete a cost center (alias for /centros-custo/:id)',
      },
    }
  )

  // =====================================
  // PAYMENT METHODS
  // =====================================

  .get(
    '/metodos-pagamento',
    async ({ finance, query }) => {
      const result = await finance.useCases.listPaymentMethods.execute({
        activeOnly: query.active_only,
        skip: query.skip,
        limit: query.limit,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: catalogListQuery,
      detail: {
        tags: ['Finance - Payment Methods'],
        summary: 'List payment methods',
      },
    }
  )

  .get(
    '/metodos-pagamento/:id',
    async ({ finance, params }) => {
      const result = await finance.useCases.getPaymentMethod.execute(params.id)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Payment Methods'],
        summary: 'Get payment method by ID',
      },
    }
  )

  .post(
    '/metodos-pagamento',
    async ({ finance, body }) => {
      const result = await finance.useCases.createPaymentMethod.execute(body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      body: t.Object({
        name: t.String({ minLength: 1 }),
        description: t.Optional(t.Nullable(t.String())),
        isActive: t.Optional(t.Boolean()),
      }),
      detail: {
        tags: ['Finance - Payment Methods'],
        summary: 'Create a payment method',
      },
    }
  )

  .put(
    '/metodos-pagamento/:id',
    async ({ finance, params, body }) => {
      const result = await finance.useCases.updatePaymentMethod.execute(params.id, body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      body: t.Object({
        name: t.Optional(t.String()),
        description: t.Optional(t.Nullable(t.String())),
        isActive: t.Optional(t.Boolean()),
      }),
      detail: {
        tags: ['Finance - Payment Methods'],
        summary: 'Update a payment method',
      },
    }
  )

  .delete(
    '/metodos-pagamento/:id',
    async ({ finance, params }) => {
      await finance.useCases.deletePaymentMethod.execute(params.id)
      return { success: true as const, message: 'Payment method deleted successfully' }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Payment Methods'],
        summary: 'Delete a payment method',
      },
    }
  )

  // =====================================
  // BANK ACCOUNTS (Portuguese: /contas-bancarias)
  // =====================================

  .get(
    '/contas-bancarias',
    async ({ finance, query }) => {
      const result = await finance.useCases.listBankAccounts.execute({
        activeOnly: query.active_only,
        search: query.search,
        skip: query.skip,
        limit: query.limit,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: bankAccountListQuery,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'List bank accounts',
      },
    }
  )

  .get(
    '/contas-bancarias/:id',
    async ({ finance, params }) => {
      const result = await finance.useCases.getBankAccount.execute(params.id)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'Get bank account by ID',
      },
    }
  )

  .post(
    '/contas-bancarias',
    async ({ finance, body }) => {
      const result = await finance.useCases.createBankAccount.execute(body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      body: bankAccountBody,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'Create a bank account',
      },
    }
  )

  .put(
    '/contas-bancarias/:id',
    async ({ finance, params, body }) => {
      const result = await finance.useCases.updateBankAccount.execute(params.id, body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      body: bankAccountUpdateBody,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'Update a bank account',
      },
    }
  )

  .delete(
    '/contas-bancarias/:id',
    async ({ finance, params }) => {
      await finance.useCases.deleteBankAccount.execute(params.id)
      return { success: true as const, message: 'Bank account deleted successfully' }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'Delete a bank account',
      },
    }
  )

  // =====================================
  // BANK ACCOUNTS ALIAS (English: /bank-accounts)
  // =====================================

  .get(
    '/bank-accounts',
    async ({ finance, query }) => {
      const result = await finance.useCases.listBankAccounts.execute({
        activeOnly: query.active_only,
        search: query.search,
        skip: query.skip,
        limit: query.limit,
      })

      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      query: bankAccountListQuery,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'List bank accounts (alias for /contas-bancarias)',
      },
    }
  )

  .get(
    '/bank-accounts/:id',
    async ({ finance, params }) => {
      const result = await finance.useCases.getBankAccount.execute(params.id)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'Get bank account by ID (alias for /contas-bancarias/:id)',
      },
    }
  )

  .post(
    '/bank-accounts',
    async ({ finance, body }) => {
      const result = await finance.useCases.createBankAccount.execute(body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      body: bankAccountBody,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'Create a bank account (alias for /contas-bancarias)',
      },
    }
  )

  .put(
    '/bank-accounts/:id',
    async ({ finance, params, body }) => {
      const result = await finance.useCases.updateBankAccount.execute(params.id, body)
      return { success: true as const, data: result }
    },
    {
      requireAuth: true,
      params: idParam,
      body: bankAccountUpdateBody,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'Update a bank account (alias for /contas-bancarias/:id)',
      },
    }
  )

  .delete(
    '/bank-accounts/:id',
    async ({ finance, params }) => {
      await finance.useCases.deleteBankAccount.execute(params.id)
      return { success: true as const, message: 'Bank account deleted successfully' }
    },
    {
      requireAuth: true,
      params: idParam,
      detail: {
        tags: ['Finance - Bank Accounts'],
        summary: 'Delete a bank account (alias for /contas-bancarias/:id)',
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
            (SELECT count(*) FROM accounts) AS accounts_count,
            (SELECT count(*) FROM account_categories) AS categories_count,
            (SELECT count(*) FROM cost_centers) AS cost_centers_count,
            (SELECT count(*) FROM payment_methods) AS payment_methods_count,
            (SELECT count(*) FROM bank_accounts) AS bank_accounts_count
        `)
        const row = result[0] as Record<string, unknown> | undefined
        checks.database = 'ok'
        checks.accounts = String(row?.accounts_count ?? 0)
        checks.categories = String(row?.categories_count ?? 0)
        checks.costCenters = String(row?.cost_centers_count ?? 0)
        checks.paymentMethods = String(row?.payment_methods_count ?? 0)
        checks.bankAccounts = String(row?.bank_accounts_count ?? 0)
      } catch {
        checks.database = 'error'
        status = 'error'
      }

      return {
        status,
        service: 'finance',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        tables: checks,
      }
    },
    {
      requireAuth: true,
      detail: {
        tags: ['Finance - Health'],
        summary: 'Finance BC health check',
        description:
          'Returns health status of the Finance bounded context including database connectivity and table counts',
      },
    }
  )
