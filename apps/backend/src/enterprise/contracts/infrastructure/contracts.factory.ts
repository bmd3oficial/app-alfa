import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleAttachmentRepository } from '@/shared/infra/database/drizzle-attachment.repository'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
import { contractAttachments } from '@/shared/infra/database/schema/contracts'
import { CreateContractUseCase } from '../application/use-cases/create-contract.use-case'
import { DeleteContractUseCase } from '../application/use-cases/delete-contract.use-case'
import { DeleteContractAttachmentUseCase } from '../application/use-cases/delete-contract-attachment.use-case'
import { DownloadContractAttachmentUseCase } from '../application/use-cases/download-contract-attachment.use-case'
import { GetContractUseCase } from '../application/use-cases/get-contract.use-case'
import { GetContractsSummaryUseCase } from '../application/use-cases/get-contracts-summary.use-case'
import { GetExpiringContractsUseCase } from '../application/use-cases/get-expiring-contracts.use-case'
import { ListContractAttachmentsUseCase } from '../application/use-cases/list-contract-attachments.use-case'
import { ListContractsUseCase } from '../application/use-cases/list-contracts.use-case'
import { ListContractsSimpleUseCase } from '../application/use-cases/list-contracts-simple.use-case'
import { UpdateContractUseCase } from '../application/use-cases/update-contract.use-case'
import { UploadContractAttachmentUseCase } from '../application/use-cases/upload-contract-attachment.use-case'
import type {
  ContractAttachment,
  CreateContractAttachmentInput,
  ListContractAttachmentsOptions,
} from '../domain/contract-attachment.entity'
import type { ContractAttachmentRepository } from '../domain/contract-attachment.repository'
import { DrizzleContractRepository } from './repositories/drizzle-contract.repository'
import { DrizzleContractQuantityService } from './services/drizzle-contract-quantity.service'

export interface ContractsDependencies {
  repository: DrizzleContractRepository
  attachmentRepository: ContractAttachmentRepository
  quantityService: DrizzleContractQuantityService
  useCases: {
    createContract: CreateContractUseCase
    getContract: GetContractUseCase
    listContracts: ListContractsUseCase
    listContractsSimple: ListContractsSimpleUseCase
    updateContract: UpdateContractUseCase
    deleteContract: DeleteContractUseCase
    getContractsSummary: GetContractsSummaryUseCase
    getExpiringContracts: GetExpiringContractsUseCase
    uploadContractAttachment: UploadContractAttachmentUseCase
    listContractAttachments: ListContractAttachmentsUseCase
    downloadContractAttachment: DownloadContractAttachmentUseCase
    deleteContractAttachment: DeleteContractAttachmentUseCase
  }
}

/**
 * Factory function that creates all dependencies for the Contracts Bounded Context.
 */
export function createContractsDependencies(
  db: Database,
  fileStorage: FileStoragePort,
  eventBus: EventBus
): ContractsDependencies {
  const repository = new DrizzleContractRepository(db)
  const attachmentRepository = new DrizzleAttachmentRepository<
    ContractAttachment,
    CreateContractAttachmentInput,
    ListContractAttachmentsOptions
  >(db, {
    table: contractAttachments,
    idColumn: contractAttachments.id,
    ownerIdColumn: contractAttachments.contractId,
    uploadedAtColumn: contractAttachments.uploadedAt,
    getOwnerId: (options) => options.contractId,
    toInsertValues: (input) => ({
      contractId: input.contractId,
      filename: input.filename,
      originalFilename: input.originalFilename,
      filePath: input.filePath,
      fileSize: input.fileSize,
      contentType: input.contentType,
    }),
  })
  const quantityService = new DrizzleContractQuantityService(db)
  const uow = new DrizzleUnitOfWork(db)

  return {
    repository,
    attachmentRepository,
    quantityService,
    useCases: {
      createContract: new CreateContractUseCase(repository, uow, eventBus),
      getContract: new GetContractUseCase(repository),
      listContracts: new ListContractsUseCase(repository),
      listContractsSimple: new ListContractsSimpleUseCase(repository),
      updateContract: new UpdateContractUseCase(repository, uow, eventBus),
      deleteContract: new DeleteContractUseCase(repository, uow, eventBus),
      getContractsSummary: new GetContractsSummaryUseCase(repository),
      getExpiringContracts: new GetExpiringContractsUseCase(repository),
      uploadContractAttachment: new UploadContractAttachmentUseCase(
        repository,
        attachmentRepository,
        fileStorage,
        uow,
        eventBus
      ),
      listContractAttachments: new ListContractAttachmentsUseCase(attachmentRepository),
      downloadContractAttachment: new DownloadContractAttachmentUseCase(
        attachmentRepository,
        fileStorage
      ),
      deleteContractAttachment: new DeleteContractAttachmentUseCase(
        attachmentRepository,
        fileStorage,
        uow,
        eventBus
      ),
    },
  }
}
