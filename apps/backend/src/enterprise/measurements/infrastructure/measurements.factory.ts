import { DrizzleContractRepository } from '@/enterprise/contracts/infrastructure/repositories/drizzle-contract.repository'
import { DrizzleContractQuantityService } from '@/enterprise/contracts/infrastructure/services/drizzle-contract-quantity.service'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { UnitOfWork } from '@/shared/domain/unit-of-work'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
import { BulkDeleteMeasurementsUseCase } from '../application/use-cases/bulk-delete-measurements.use-case'
import { CreateMeasurementUseCase } from '../application/use-cases/create-measurement.use-case'
import { DeleteAttachmentUseCase } from '../application/use-cases/delete-attachment.use-case'
import { DeleteMeasurementUseCase } from '../application/use-cases/delete-measurement.use-case'
import { GetAttachmentUseCase } from '../application/use-cases/get-attachment.use-case'
import { GetContractInfoUseCase } from '../application/use-cases/get-contract-info.use-case'
import { GetMeasurementUseCase } from '../application/use-cases/get-measurement.use-case'
import { ListAttachmentsUseCase } from '../application/use-cases/list-attachments.use-case'
import { ListMeasurementsUseCase } from '../application/use-cases/list-measurements.use-case'
import { ListMeasurementsByDriverUseCase } from '../application/use-cases/list-measurements-by-driver.use-case'
import { ListUniqueClientsUseCase } from '../application/use-cases/list-unique-clients.use-case'
import { ListUniqueDriversUseCase } from '../application/use-cases/list-unique-drivers.use-case'
import { ListUniquePlatesUseCase } from '../application/use-cases/list-unique-plates.use-case'
import { UpdateMeasurementUseCase } from '../application/use-cases/update-measurement.use-case'
import { UploadAttachmentUseCase } from '../application/use-cases/upload-attachment.use-case'
import type { MeasurementRepository } from '../domain/measurement.repository'
import type { MeasurementAttachmentRepository } from '../domain/measurement-attachment.repository'
import { DrizzleMeasurementRepository } from './repositories/drizzle-measurement.repository'
import { DrizzleMeasurementAttachmentRepository } from './repositories/drizzle-measurement-attachment.repository'

/**
 * Dependencies provided by the measurements bounded context.
 */
export interface MeasurementsDependencies {
  repository: MeasurementRepository
  attachmentRepository: MeasurementAttachmentRepository
  uow: UnitOfWork
  useCases: {
    getMeasurement: GetMeasurementUseCase
    listMeasurements: ListMeasurementsUseCase
    createMeasurement: CreateMeasurementUseCase
    updateMeasurement: UpdateMeasurementUseCase
    deleteMeasurement: DeleteMeasurementUseCase
    bulkDeleteMeasurements: BulkDeleteMeasurementsUseCase
    listMeasurementsByDriver: ListMeasurementsByDriverUseCase
    listUniqueDrivers: ListUniqueDriversUseCase
    listUniquePlates: ListUniquePlatesUseCase
    listUniqueClients: ListUniqueClientsUseCase
    getContractInfo: GetContractInfoUseCase
    listAttachments: ListAttachmentsUseCase
    uploadAttachment: UploadAttachmentUseCase
    getAttachment: GetAttachmentUseCase
    deleteAttachment: DeleteAttachmentUseCase
  }
}

/**
 * Factory function to create all measurements bounded context dependencies.
 *
 * Note: This BC has dependencies on Contracts BC for:
 * - ContractRepository (to fetch contract for pricing)
 * - ContractQuantityService (to update consumed_quantity)
 */
/**
 * Default upload directory for attachment path validation (used by GetAttachmentUseCase).
 */
const DEFAULT_UPLOAD_DIR = process.env.UPLOAD_DIR ?? './uploads'

export function createMeasurementsDependencies(
  db: Database,
  eventBus: EventBus,
  fileStorage: FileStoragePort
): MeasurementsDependencies {
  const repository = new DrizzleMeasurementRepository(db)
  const attachmentRepository = new DrizzleMeasurementAttachmentRepository(db)
  const uow = new DrizzleUnitOfWork(db)

  // Dependencies from Contracts BC
  const contractRepository = new DrizzleContractRepository(db)
  const contractQuantityService = new DrizzleContractQuantityService(db)

  return {
    repository,
    attachmentRepository,
    uow,
    useCases: {
      getMeasurement: new GetMeasurementUseCase(repository),
      listMeasurements: new ListMeasurementsUseCase(repository),
      createMeasurement: new CreateMeasurementUseCase(
        repository,
        contractRepository,
        contractQuantityService,
        uow,
        eventBus
      ),
      updateMeasurement: new UpdateMeasurementUseCase(
        repository,
        contractRepository,
        contractQuantityService,
        uow,
        eventBus
      ),
      deleteMeasurement: new DeleteMeasurementUseCase(
        repository,
        contractQuantityService,
        uow,
        eventBus
      ),
      bulkDeleteMeasurements: new BulkDeleteMeasurementsUseCase(
        repository,
        contractQuantityService,
        uow,
        eventBus
      ),
      listMeasurementsByDriver: new ListMeasurementsByDriverUseCase(repository),
      listUniqueDrivers: new ListUniqueDriversUseCase(repository),
      listUniquePlates: new ListUniquePlatesUseCase(repository),
      listUniqueClients: new ListUniqueClientsUseCase(repository),
      getContractInfo: new GetContractInfoUseCase(contractRepository),
      listAttachments: new ListAttachmentsUseCase(repository, attachmentRepository),
      uploadAttachment: new UploadAttachmentUseCase(repository, attachmentRepository, fileStorage),
      getAttachment: new GetAttachmentUseCase(repository, attachmentRepository, DEFAULT_UPLOAD_DIR),
      deleteAttachment: new DeleteAttachmentUseCase(repository, attachmentRepository, uow),
    },
  }
}
