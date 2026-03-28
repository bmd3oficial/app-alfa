import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
// Bank Account Use Cases
import {
  CreateBankAccountUseCase,
  DeleteBankAccountUseCase,
  GetBankAccountUseCase,
  ListBankAccountsUseCase,
  UpdateBankAccountUseCase,
} from '../application/use-cases/bank-accounts-crud.use-case'
import { BulkActionAccountsUseCase } from '../application/use-cases/bulk-action-accounts.use-case'
// Category Use Cases
import {
  CreateCategoryUseCase,
  DeleteCategoryUseCase,
  GetCategoryUseCase,
  ListCategoriesUseCase,
  UpdateCategoryUseCase,
} from '../application/use-cases/categories-crud.use-case'
// Cost Center Use Cases
import {
  CreateCostCenterUseCase,
  DeleteCostCenterUseCase,
  GetCostCenterUseCase,
  ListCostCentersUseCase,
  UpdateCostCenterUseCase,
} from '../application/use-cases/cost-centers-crud.use-case'
import { CreateAccountUseCase } from '../application/use-cases/create-account.use-case'
import { DeleteAccountUseCase } from '../application/use-cases/delete-account.use-case'
import { DeleteAccountAttachmentUseCase } from '../application/use-cases/delete-account-attachment.use-case'
import { GenerateTicketUseCase } from '../application/use-cases/generate-ticket.use-case'
// Account Use Cases
import { GetAccountUseCase } from '../application/use-cases/get-account.use-case'
import { GetAccountsByStatusUseCase } from '../application/use-cases/get-accounts-by-status.use-case'
import { GetFinancialSummaryUseCase } from '../application/use-cases/get-financial-summary.use-case'
import { GetOverdueAccountsUseCase } from '../application/use-cases/get-overdue-accounts.use-case'
// Attachment Use Cases
import { ListAccountAttachmentsUseCase } from '../application/use-cases/list-account-attachments.use-case'
import { ListAccountsUseCase } from '../application/use-cases/list-accounts.use-case'
import { MarkAccountAsPaidUseCase } from '../application/use-cases/mark-account-as-paid.use-case'
// Payment Method Use Cases
import {
  CreatePaymentMethodUseCase,
  DeletePaymentMethodUseCase,
  GetPaymentMethodUseCase,
  ListPaymentMethodsUseCase,
  UpdatePaymentMethodUseCase,
} from '../application/use-cases/payment-methods-crud.use-case'
import { UpdateAccountUseCase } from '../application/use-cases/update-account.use-case'
import { UploadAccountAttachmentUseCase } from '../application/use-cases/upload-account-attachment.use-case'
// Repositories
import { DrizzleAccountRepository } from './repositories/drizzle-account.repository'
import { DrizzleBankAccountRepository } from './repositories/drizzle-bank-account.repository'
import { DrizzleCategoryRepository } from './repositories/drizzle-category.repository'
import { DrizzleCostCenterRepository } from './repositories/drizzle-cost-center.repository'
import { DrizzlePaymentMethodRepository } from './repositories/drizzle-payment-method.repository'

export interface FinanceDependencies {
  repositories: {
    account: DrizzleAccountRepository
    category: DrizzleCategoryRepository
    costCenter: DrizzleCostCenterRepository
    paymentMethod: DrizzlePaymentMethodRepository
    bankAccount: DrizzleBankAccountRepository
  }
  useCases: {
    // Accounts
    getAccount: GetAccountUseCase
    listAccounts: ListAccountsUseCase
    createAccount: CreateAccountUseCase
    updateAccount: UpdateAccountUseCase
    deleteAccount: DeleteAccountUseCase
    markAccountAsPaid: MarkAccountAsPaidUseCase
    bulkActionAccounts: BulkActionAccountsUseCase
    getOverdueAccounts: GetOverdueAccountsUseCase
    getAccountsByStatus: GetAccountsByStatusUseCase
    getFinancialSummary: GetFinancialSummaryUseCase
    generateTicket: GenerateTicketUseCase
    // Attachments
    listAccountAttachments: ListAccountAttachmentsUseCase
    uploadAccountAttachment: UploadAccountAttachmentUseCase
    deleteAccountAttachment: DeleteAccountAttachmentUseCase
    // Categories
    listCategories: ListCategoriesUseCase
    getCategory: GetCategoryUseCase
    createCategory: CreateCategoryUseCase
    updateCategory: UpdateCategoryUseCase
    deleteCategory: DeleteCategoryUseCase
    // Cost Centers
    listCostCenters: ListCostCentersUseCase
    getCostCenter: GetCostCenterUseCase
    createCostCenter: CreateCostCenterUseCase
    updateCostCenter: UpdateCostCenterUseCase
    deleteCostCenter: DeleteCostCenterUseCase
    // Payment Methods
    listPaymentMethods: ListPaymentMethodsUseCase
    getPaymentMethod: GetPaymentMethodUseCase
    createPaymentMethod: CreatePaymentMethodUseCase
    updatePaymentMethod: UpdatePaymentMethodUseCase
    deletePaymentMethod: DeletePaymentMethodUseCase
    // Bank Accounts
    listBankAccounts: ListBankAccountsUseCase
    getBankAccount: GetBankAccountUseCase
    createBankAccount: CreateBankAccountUseCase
    updateBankAccount: UpdateBankAccountUseCase
    deleteBankAccount: DeleteBankAccountUseCase
  }
}

export function createFinanceDependencies(
  db: Database,
  eventBus: EventBus,
  fileStorage: FileStoragePort
): FinanceDependencies {
  const accountRepository = new DrizzleAccountRepository(db)
  const categoryRepository = new DrizzleCategoryRepository(db)
  const costCenterRepository = new DrizzleCostCenterRepository(db)
  const paymentMethodRepository = new DrizzlePaymentMethodRepository(db)
  const bankAccountRepository = new DrizzleBankAccountRepository(db)
  const uow = new DrizzleUnitOfWork(db)

  return {
    repositories: {
      account: accountRepository,
      category: categoryRepository,
      costCenter: costCenterRepository,
      paymentMethod: paymentMethodRepository,
      bankAccount: bankAccountRepository,
    },
    useCases: {
      // Accounts
      getAccount: new GetAccountUseCase(accountRepository),
      listAccounts: new ListAccountsUseCase(accountRepository),
      createAccount: new CreateAccountUseCase(accountRepository, uow, eventBus),
      updateAccount: new UpdateAccountUseCase(accountRepository, uow, eventBus),
      deleteAccount: new DeleteAccountUseCase(accountRepository, uow, eventBus),
      markAccountAsPaid: new MarkAccountAsPaidUseCase(accountRepository, uow, eventBus),
      bulkActionAccounts: new BulkActionAccountsUseCase(accountRepository),
      getOverdueAccounts: new GetOverdueAccountsUseCase(accountRepository),
      getAccountsByStatus: new GetAccountsByStatusUseCase(accountRepository),
      getFinancialSummary: new GetFinancialSummaryUseCase(accountRepository),
      generateTicket: new GenerateTicketUseCase(accountRepository),
      // Attachments
      listAccountAttachments: new ListAccountAttachmentsUseCase(accountRepository),
      uploadAccountAttachment: new UploadAccountAttachmentUseCase(accountRepository, fileStorage),
      deleteAccountAttachment: new DeleteAccountAttachmentUseCase(accountRepository),
      // Categories
      listCategories: new ListCategoriesUseCase(categoryRepository),
      getCategory: new GetCategoryUseCase(categoryRepository),
      createCategory: new CreateCategoryUseCase(categoryRepository),
      updateCategory: new UpdateCategoryUseCase(categoryRepository),
      deleteCategory: new DeleteCategoryUseCase(categoryRepository),
      // Cost Centers
      listCostCenters: new ListCostCentersUseCase(costCenterRepository),
      getCostCenter: new GetCostCenterUseCase(costCenterRepository),
      createCostCenter: new CreateCostCenterUseCase(costCenterRepository),
      updateCostCenter: new UpdateCostCenterUseCase(costCenterRepository),
      deleteCostCenter: new DeleteCostCenterUseCase(costCenterRepository),
      // Payment Methods
      listPaymentMethods: new ListPaymentMethodsUseCase(paymentMethodRepository),
      getPaymentMethod: new GetPaymentMethodUseCase(paymentMethodRepository),
      createPaymentMethod: new CreatePaymentMethodUseCase(paymentMethodRepository),
      updatePaymentMethod: new UpdatePaymentMethodUseCase(paymentMethodRepository),
      deletePaymentMethod: new DeletePaymentMethodUseCase(paymentMethodRepository),
      // Bank Accounts
      listBankAccounts: new ListBankAccountsUseCase(bankAccountRepository),
      getBankAccount: new GetBankAccountUseCase(bankAccountRepository),
      createBankAccount: new CreateBankAccountUseCase(bankAccountRepository),
      updateBankAccount: new UpdateBankAccountUseCase(bankAccountRepository),
      deleteBankAccount: new DeleteBankAccountUseCase(bankAccountRepository),
    },
  }
}
