import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleAttachmentRepository } from '@/shared/infra/database/drizzle-attachment.repository'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
import { supplierAttachments } from '@/shared/infra/database/schema/suppliers'
import { CreateSupplierUseCase } from '../application/use-cases/create-supplier.use-case'
import { CreateSupplierContractUseCase } from '../application/use-cases/create-supplier-contract.use-case'
import { DeleteSupplierUseCase } from '../application/use-cases/delete-supplier.use-case'
import { DeleteSupplierAttachmentUseCase } from '../application/use-cases/delete-supplier-attachment.use-case'
import { DeleteSupplierContractUseCase } from '../application/use-cases/delete-supplier-contract.use-case'
import { DownloadSupplierAttachmentUseCase } from '../application/use-cases/download-supplier-attachment.use-case'
import { GetSupplierUseCase } from '../application/use-cases/get-supplier.use-case'
import { GetSupplierByDocumentUseCase } from '../application/use-cases/get-supplier-by-document.use-case'
import { GetSupplierContractUseCase } from '../application/use-cases/get-supplier-contract.use-case'
import { GetSupplierStatsUseCase } from '../application/use-cases/get-supplier-stats.use-case'
import { ListSupplierAttachmentsUseCase } from '../application/use-cases/list-supplier-attachments.use-case'
import { ListSupplierCategoriesUseCase } from '../application/use-cases/list-supplier-categories.use-case'
import { ListSupplierContractsUseCase } from '../application/use-cases/list-supplier-contracts.use-case'
import { ListSupplierTransactionsUseCase } from '../application/use-cases/list-supplier-transactions.use-case'
import { ListSuppliersUseCase } from '../application/use-cases/list-suppliers.use-case'
import { ToggleSupplierActiveUseCase } from '../application/use-cases/toggle-supplier-active.use-case'
import { UpdateSupplierUseCase } from '../application/use-cases/update-supplier.use-case'
import { UpdateSupplierContractUseCase } from '../application/use-cases/update-supplier-contract.use-case'
import { UploadSupplierAttachmentUseCase } from '../application/use-cases/upload-supplier-attachment.use-case'
import type {
  CreateSupplierAttachmentInput,
  ListSupplierAttachmentsOptions,
  SupplierAttachment,
} from '../domain/supplier-attachment.entity'
import type { SupplierAttachmentRepository } from '../domain/supplier-attachment.repository'
import { DrizzleSupplierRepository } from './repositories/drizzle-supplier.repository'
import { DrizzleSupplierContractRepository } from './repositories/drizzle-supplier-contract.repository'
import { DrizzleAccountsQueryAdapter } from './services/drizzle-accounts-query.adapter'

export interface SuppliersDependencies {
  repository: DrizzleSupplierRepository
  contractRepository: DrizzleSupplierContractRepository
  attachmentRepository: SupplierAttachmentRepository
  useCases: {
    listSuppliers: ListSuppliersUseCase
    getSupplier: GetSupplierUseCase
    getSupplierByDocument: GetSupplierByDocumentUseCase
    createSupplier: CreateSupplierUseCase
    updateSupplier: UpdateSupplierUseCase
    deleteSupplier: DeleteSupplierUseCase
    toggleSupplierActive: ToggleSupplierActiveUseCase
    listSupplierCategories: ListSupplierCategoriesUseCase
    getSupplierStats: GetSupplierStatsUseCase
    listSupplierTransactions: ListSupplierTransactionsUseCase
    listSupplierContracts: ListSupplierContractsUseCase
    getSupplierContract: GetSupplierContractUseCase
    createSupplierContract: CreateSupplierContractUseCase
    updateSupplierContract: UpdateSupplierContractUseCase
    deleteSupplierContract: DeleteSupplierContractUseCase
    uploadSupplierAttachment: UploadSupplierAttachmentUseCase
    listSupplierAttachments: ListSupplierAttachmentsUseCase
    downloadSupplierAttachment: DownloadSupplierAttachmentUseCase
    deleteSupplierAttachment: DeleteSupplierAttachmentUseCase
  }
}

/**
 * Factory function that creates all dependencies for the Suppliers Bounded Context.
 */
export function createSuppliersDependencies(
  db: Database,
  fileStorage: FileStoragePort,
  eventBus: EventBus
): SuppliersDependencies {
  const accountsQueryAdapter = new DrizzleAccountsQueryAdapter(db)
  const repository = new DrizzleSupplierRepository(db, accountsQueryAdapter)
  const contractRepository = new DrizzleSupplierContractRepository(db)
  const attachmentRepository = new DrizzleAttachmentRepository<
    SupplierAttachment,
    CreateSupplierAttachmentInput,
    ListSupplierAttachmentsOptions
  >(db, {
    table: supplierAttachments,
    idColumn: supplierAttachments.id,
    ownerIdColumn: supplierAttachments.supplierId,
    uploadedAtColumn: supplierAttachments.uploadedAt,
    getOwnerId: (options) => options.supplierId,
    toInsertValues: (input) => ({
      supplierId: input.supplierId,
      filename: input.filename,
      originalFilename: input.originalFilename,
      filePath: input.filePath,
      fileSize: input.fileSize,
      contentType: input.contentType,
    }),
  })
  const uow = new DrizzleUnitOfWork(db)

  return {
    repository,
    contractRepository,
    attachmentRepository,
    useCases: {
      listSuppliers: new ListSuppliersUseCase(repository),
      getSupplier: new GetSupplierUseCase(repository),
      getSupplierByDocument: new GetSupplierByDocumentUseCase(repository),
      createSupplier: new CreateSupplierUseCase(repository, uow, eventBus),
      updateSupplier: new UpdateSupplierUseCase(repository, uow, eventBus),
      deleteSupplier: new DeleteSupplierUseCase(repository, eventBus),
      toggleSupplierActive: new ToggleSupplierActiveUseCase(repository),
      listSupplierCategories: new ListSupplierCategoriesUseCase(repository),
      getSupplierStats: new GetSupplierStatsUseCase(repository),
      listSupplierTransactions: new ListSupplierTransactionsUseCase(repository),
      listSupplierContracts: new ListSupplierContractsUseCase(contractRepository),
      getSupplierContract: new GetSupplierContractUseCase(contractRepository),
      createSupplierContract: new CreateSupplierContractUseCase(
        repository,
        contractRepository,
        uow
      ),
      updateSupplierContract: new UpdateSupplierContractUseCase(contractRepository, uow),
      deleteSupplierContract: new DeleteSupplierContractUseCase(contractRepository),
      uploadSupplierAttachment: new UploadSupplierAttachmentUseCase(
        repository,
        attachmentRepository,
        fileStorage,
        uow,
        eventBus
      ),
      listSupplierAttachments: new ListSupplierAttachmentsUseCase(attachmentRepository),
      downloadSupplierAttachment: new DownloadSupplierAttachmentUseCase(
        attachmentRepository,
        fileStorage
      ),
      deleteSupplierAttachment: new DeleteSupplierAttachmentUseCase(
        attachmentRepository,
        fileStorage,
        uow,
        eventBus
      ),
    },
  }
}
