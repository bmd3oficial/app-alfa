import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleAttachmentRepository } from '@/shared/infra/database/drizzle-attachment.repository'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
import { clientAttachments } from '@/shared/infra/database/schema/clients'
import { CreateClientUseCase } from '../application/use-cases/create-client.use-case'
import { DeleteClientUseCase } from '../application/use-cases/delete-client.use-case'
import { DeleteClientAttachmentUseCase } from '../application/use-cases/delete-client-attachment.use-case'
import { DownloadClientAttachmentUseCase } from '../application/use-cases/download-client-attachment.use-case'
import { GetClientUseCase } from '../application/use-cases/get-client.use-case'
import {
  GetClientByCnpjUseCase,
  GetClientByTaxIdUseCase,
} from '../application/use-cases/get-client-by-tax-id.use-case'
import { GetClientStatsUseCase } from '../application/use-cases/get-client-stats.use-case'
import { ListClientAttachmentsUseCase } from '../application/use-cases/list-client-attachments.use-case'
import { ListClientContractsUseCase } from '../application/use-cases/list-client-contracts.use-case'
import { ListClientsUseCase } from '../application/use-cases/list-clients.use-case'
import { UpdateClientUseCase } from '../application/use-cases/update-client.use-case'
import { UploadClientAttachmentUseCase } from '../application/use-cases/upload-client-attachment.use-case'
import type {
  ClientAttachment,
  CreateClientAttachmentInput,
  ListClientAttachmentsOptions,
} from '../domain/client-attachment.entity'
import type { ClientAttachmentRepository } from '../domain/client-attachment.repository'
import { DrizzleClientRepository } from './repositories/drizzle-client.repository'

export interface ClientsDependencies {
  repository: DrizzleClientRepository
  attachmentRepository: ClientAttachmentRepository
  useCases: {
    listClients: ListClientsUseCase
    getClient: GetClientUseCase
    getClientByTaxId: GetClientByTaxIdUseCase
    getClientByCnpj: GetClientByCnpjUseCase
    createClient: CreateClientUseCase
    updateClient: UpdateClientUseCase
    deleteClient: DeleteClientUseCase
    getClientStats: GetClientStatsUseCase
    listClientContracts: ListClientContractsUseCase
    uploadClientAttachment: UploadClientAttachmentUseCase
    listClientAttachments: ListClientAttachmentsUseCase
    downloadClientAttachment: DownloadClientAttachmentUseCase
    deleteClientAttachment: DeleteClientAttachmentUseCase
  }
}

/**
 * Factory function that creates all dependencies for the Clients Bounded Context.
 */
export function createClientsDependencies(
  db: Database,
  fileStorage: FileStoragePort,
  eventBus: EventBus
): ClientsDependencies {
  const repository = new DrizzleClientRepository(db)
  const attachmentRepository = new DrizzleAttachmentRepository<
    ClientAttachment,
    CreateClientAttachmentInput,
    ListClientAttachmentsOptions
  >(db, {
    table: clientAttachments,
    idColumn: clientAttachments.id,
    ownerIdColumn: clientAttachments.clientId,
    uploadedAtColumn: clientAttachments.uploadedAt,
    getOwnerId: (options) => options.clientId,
    toInsertValues: (input) => ({
      clientId: input.clientId,
      filename: input.filename,
      originalFilename: input.originalFilename,
      filePath: input.filePath,
      fileSize: input.fileSize,
      contentType: input.contentType,
    }),
  })
  const uow = new DrizzleUnitOfWork(db)
  const getClientByTaxId = new GetClientByTaxIdUseCase(repository)

  return {
    repository,
    attachmentRepository,
    useCases: {
      listClients: new ListClientsUseCase(repository),
      getClient: new GetClientUseCase(repository),
      getClientByTaxId,
      getClientByCnpj: new GetClientByCnpjUseCase(getClientByTaxId),
      createClient: new CreateClientUseCase(repository, uow, eventBus),
      updateClient: new UpdateClientUseCase(repository, uow, eventBus),
      deleteClient: new DeleteClientUseCase(repository, uow, eventBus),
      getClientStats: new GetClientStatsUseCase(repository),
      listClientContracts: new ListClientContractsUseCase(repository),
      uploadClientAttachment: new UploadClientAttachmentUseCase(
        repository,
        attachmentRepository,
        fileStorage,
        uow,
        eventBus
      ),
      listClientAttachments: new ListClientAttachmentsUseCase(attachmentRepository),
      downloadClientAttachment: new DownloadClientAttachmentUseCase(
        attachmentRepository,
        fileStorage
      ),
      deleteClientAttachment: new DeleteClientAttachmentUseCase(
        attachmentRepository,
        fileStorage,
        uow,
        eventBus
      ),
    },
  }
}
