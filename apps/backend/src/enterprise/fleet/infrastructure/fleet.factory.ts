import type { EventBus } from '@/shared/domain/events/event-bus'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import type { Database } from '@/shared/infra/database/connection'
import { DrizzleAttachmentRepository } from '@/shared/infra/database/drizzle-attachment.repository'
import { DrizzleUnitOfWork } from '@/shared/infra/database/drizzle-unit-of-work'
import {
  driverAttachments,
  implementAttachments,
  supplyAttachments,
  vehicleAttachments,
} from '@/shared/infra/database/schema/fleet'
import { CreateDriverUseCase } from '../application/use-cases/driver/create-driver.use-case'
import { CreateDriverCommentUseCase } from '../application/use-cases/driver/create-driver-comment.use-case'
import { DeleteDriverUseCase } from '../application/use-cases/driver/delete-driver.use-case'
import { DeleteDriverAttachmentUseCase } from '../application/use-cases/driver/delete-driver-attachment.use-case'
import { DownloadDriverAttachmentUseCase } from '../application/use-cases/driver/download-driver-attachment.use-case'
import { GetDriverUseCase } from '../application/use-cases/driver/get-driver.use-case'
import { GetDriverByCpfUseCase } from '../application/use-cases/driver/get-driver-by-cpf.use-case'
import { GetExpiringCnhUseCase } from '../application/use-cases/driver/get-expiring-cnh.use-case'
import { ListDriverAttachmentsUseCase } from '../application/use-cases/driver/list-driver-attachments.use-case'
import { ListDriverCommentsUseCase } from '../application/use-cases/driver/list-driver-comments.use-case'
import { ListDriversUseCase } from '../application/use-cases/driver/list-drivers.use-case'
import { UpdateDriverUseCase } from '../application/use-cases/driver/update-driver.use-case'
import { UploadDriverAttachmentUseCase } from '../application/use-cases/driver/upload-driver-attachment.use-case'
import { CreateImplementUseCase } from '../application/use-cases/implement/create-implement.use-case'
import { DeleteImplementUseCase } from '../application/use-cases/implement/delete-implement.use-case'
import { DeleteImplementAttachmentUseCase } from '../application/use-cases/implement/delete-implement-attachment.use-case'
import { DownloadImplementAttachmentUseCase } from '../application/use-cases/implement/download-implement-attachment.use-case'
import { GetExpiringDocumentsUseCase as GetExpiringImplementDocumentsUseCase } from '../application/use-cases/implement/get-expiring-documents.use-case'
import { GetImplementUseCase } from '../application/use-cases/implement/get-implement.use-case'
import { GetImplementByChassisUseCase } from '../application/use-cases/implement/get-implement-by-chassis.use-case'
import { ListImplementAttachmentsUseCase } from '../application/use-cases/implement/list-implement-attachments.use-case'
import { ListImplementsUseCase } from '../application/use-cases/implement/list-implements.use-case'
import { UpdateImplementUseCase } from '../application/use-cases/implement/update-implement.use-case'
import { UploadImplementAttachmentUseCase } from '../application/use-cases/implement/upload-implement-attachment.use-case'
import { CreateSupplyUseCase } from '../application/use-cases/supply/create-supply.use-case'
import { CreateSupplyCommentUseCase } from '../application/use-cases/supply/create-supply-comment.use-case'
import { DeleteSupplyUseCase } from '../application/use-cases/supply/delete-supply.use-case'
import { DeleteSupplyAttachmentUseCase } from '../application/use-cases/supply/delete-supply-attachment.use-case'
import { DownloadSupplyAttachmentUseCase } from '../application/use-cases/supply/download-supply-attachment.use-case'
import { GetSupplyUseCase } from '../application/use-cases/supply/get-supply.use-case'
import { ListSuppliesUseCase } from '../application/use-cases/supply/list-supplies.use-case'
import { ListSupplyAttachmentsUseCase } from '../application/use-cases/supply/list-supply-attachments.use-case'
import { ListSupplyCommentsUseCase } from '../application/use-cases/supply/list-supply-comments.use-case'
import { UpdateSupplyUseCase } from '../application/use-cases/supply/update-supply.use-case'
import { UploadSupplyAttachmentUseCase } from '../application/use-cases/supply/upload-supply-attachment.use-case'
import { CreateVehicleUseCase } from '../application/use-cases/vehicle/create-vehicle.use-case'
import { CreateVehicleCommentUseCase } from '../application/use-cases/vehicle/create-vehicle-comment.use-case'
import { DeleteVehicleUseCase } from '../application/use-cases/vehicle/delete-vehicle.use-case'
import { DeleteVehicleAttachmentUseCase } from '../application/use-cases/vehicle/delete-vehicle-attachment.use-case'
import { DownloadVehicleAttachmentUseCase } from '../application/use-cases/vehicle/download-vehicle-attachment.use-case'
import { GetExpiringDocumentsUseCase } from '../application/use-cases/vehicle/get-expiring-documents.use-case'
import { GetVehicleUseCase } from '../application/use-cases/vehicle/get-vehicle.use-case'
import { GetVehicleByPlateUseCase } from '../application/use-cases/vehicle/get-vehicle-by-placa.use-case'
import { ListVehicleAttachmentsUseCase } from '../application/use-cases/vehicle/list-vehicle-attachments.use-case'
import { ListVehicleCommentsUseCase } from '../application/use-cases/vehicle/list-vehicle-comments.use-case'
import { ListVehiclesUseCase } from '../application/use-cases/vehicle/list-vehicles.use-case'
import { UpdateDocumentStatusUseCase } from '../application/use-cases/vehicle/update-document-status.use-case'
import { UpdateVehicleUseCase } from '../application/use-cases/vehicle/update-vehicle.use-case'
import { UploadVehicleAttachmentUseCase } from '../application/use-cases/vehicle/upload-vehicle-attachment.use-case'
import type {
  CreateDriverAttachmentInput,
  DriverAttachment,
  ListDriverAttachmentsOptions,
} from '../domain/driver/driver-attachment.entity'
import type { DriverAttachmentRepository } from '../domain/driver/driver-attachment.repository'
import type {
  CreateImplementAttachmentInput,
  ImplementAttachment,
  ListImplementAttachmentsOptions,
} from '../domain/implement/implement-attachment.entity'
import type { ImplementAttachmentRepository } from '../domain/implement/implement-attachment.repository'
import type {
  CreateSupplyAttachmentInput,
  ListSupplyAttachmentsOptions,
  SupplyAttachment,
} from '../domain/supply/supply-attachment.entity'
import type { SupplyAttachmentRepository } from '../domain/supply/supply-attachment.repository'
import type {
  CreateVehicleAttachmentInput,
  ListVehicleAttachmentsOptions,
  VehicleAttachment,
} from '../domain/vehicle/vehicle-attachment.entity'
import type { VehicleAttachmentRepository } from '../domain/vehicle/vehicle-attachment.repository'
import { DrizzleDriverRepository } from './repositories/drizzle-driver.repository'
import { DrizzleDriverCommentRepository } from './repositories/drizzle-driver-comment.repository'
import { DrizzleImplementRepository } from './repositories/drizzle-implement.repository'
import { DrizzleSupplyRepository } from './repositories/drizzle-supply.repository'
import { DrizzleSupplyCommentRepository } from './repositories/drizzle-supply-comment.repository'
import { DrizzleVehicleRepository } from './repositories/drizzle-vehicle.repository'
import { DrizzleVehicleCommentRepository } from './repositories/drizzle-vehicle-comment.repository'

export interface FleetDependencies {
  repositories: {
    vehicle: DrizzleVehicleRepository
    vehicleAttachment: VehicleAttachmentRepository
    vehicleComment: DrizzleVehicleCommentRepository
    driver: DrizzleDriverRepository
    driverAttachment: DriverAttachmentRepository
    driverComment: DrizzleDriverCommentRepository
    implement: DrizzleImplementRepository
    implementAttachment: ImplementAttachmentRepository
    supply: DrizzleSupplyRepository
    supplyAttachment: SupplyAttachmentRepository
    supplyComment: DrizzleSupplyCommentRepository
  }
  useCases: {
    createVehicle: CreateVehicleUseCase
    getVehicle: GetVehicleUseCase
    getVehicleByPlate: GetVehicleByPlateUseCase
    getVehicleByPlaca: GetVehicleByPlateUseCase
    listVehicles: ListVehiclesUseCase
    updateVehicle: UpdateVehicleUseCase
    deleteVehicle: DeleteVehicleUseCase
    updateDocumentStatus: UpdateDocumentStatusUseCase
    getExpiringDocuments: GetExpiringDocumentsUseCase
    uploadVehicleAttachment: UploadVehicleAttachmentUseCase
    downloadVehicleAttachment: DownloadVehicleAttachmentUseCase
    deleteVehicleAttachment: DeleteVehicleAttachmentUseCase
    listVehicleAttachments: ListVehicleAttachmentsUseCase
    createVehicleComment: CreateVehicleCommentUseCase
    listVehicleComments: ListVehicleCommentsUseCase
    createDriver: CreateDriverUseCase
    getDriver: GetDriverUseCase
    getDriverByCpf: GetDriverByCpfUseCase
    getDriverByCPF: GetDriverByCpfUseCase
    listDrivers: ListDriversUseCase
    updateDriver: UpdateDriverUseCase
    deleteDriver: DeleteDriverUseCase
    getExpiringCnh: GetExpiringCnhUseCase
    getExpiringCNH: GetExpiringCnhUseCase
    uploadDriverAttachment: UploadDriverAttachmentUseCase
    downloadDriverAttachment: DownloadDriverAttachmentUseCase
    deleteDriverAttachment: DeleteDriverAttachmentUseCase
    listDriverAttachments: ListDriverAttachmentsUseCase
    createDriverComment: CreateDriverCommentUseCase
    listDriverComments: ListDriverCommentsUseCase
    createImplement: CreateImplementUseCase
    getImplement: GetImplementUseCase
    getImplementByChassis: GetImplementByChassisUseCase
    listImplements: ListImplementsUseCase
    updateImplement: UpdateImplementUseCase
    deleteImplement: DeleteImplementUseCase
    getExpiringImplementDocuments: GetExpiringImplementDocumentsUseCase
    uploadImplementAttachment: UploadImplementAttachmentUseCase
    downloadImplementAttachment: DownloadImplementAttachmentUseCase
    deleteImplementAttachment: DeleteImplementAttachmentUseCase
    listImplementAttachments: ListImplementAttachmentsUseCase
    createSupplyComment: CreateSupplyCommentUseCase
    createSupply: CreateSupplyUseCase
    deleteSupply: DeleteSupplyUseCase
    getSupply: GetSupplyUseCase
    downloadSupplyAttachment: DownloadSupplyAttachmentUseCase
    deleteSupplyAttachment: DeleteSupplyAttachmentUseCase
    listSupplyAttachments: ListSupplyAttachmentsUseCase
    listSupplyComments: ListSupplyCommentsUseCase
    listSupplies: ListSuppliesUseCase
    uploadSupplyAttachment: UploadSupplyAttachmentUseCase
    updateSupply: UpdateSupplyUseCase
  }
}

export function createFleetDependencies(
  db: Database,
  eventBus: EventBus,
  fileStorage: FileStoragePort
): FleetDependencies {
  const uow = new DrizzleUnitOfWork(db)

  const vehicleRepo = new DrizzleVehicleRepository(db)
  const vehicleAttachmentRepo = new DrizzleAttachmentRepository<
    VehicleAttachment,
    CreateVehicleAttachmentInput,
    ListVehicleAttachmentsOptions
  >(db, {
    table: vehicleAttachments,
    idColumn: vehicleAttachments.id,
    ownerIdColumn: vehicleAttachments.vehicleId,
    uploadedAtColumn: vehicleAttachments.uploadedAt,
    getOwnerId: (options) => options.vehicleId,
    toInsertValues: (input) => ({
      vehicleId: input.vehicleId,
      filename: input.filename,
      originalFilename: input.originalFilename,
      filePath: input.filePath,
      fileSize: input.fileSize,
      contentType: input.contentType,
    }),
  })
  const vehicleCommentRepo = new DrizzleVehicleCommentRepository(db)
  const driverRepo = new DrizzleDriverRepository(db)
  const driverAttachmentRepo = new DrizzleAttachmentRepository<
    DriverAttachment,
    CreateDriverAttachmentInput,
    ListDriverAttachmentsOptions
  >(db, {
    table: driverAttachments,
    idColumn: driverAttachments.id,
    ownerIdColumn: driverAttachments.driverId,
    uploadedAtColumn: driverAttachments.uploadedAt,
    getOwnerId: (options) => options.driverId,
    toInsertValues: (input) => ({
      driverId: input.driverId,
      filename: input.filename,
      originalFilename: input.originalFilename,
      filePath: input.filePath,
      fileSize: input.fileSize,
      contentType: input.contentType,
    }),
  })
  const driverCommentRepo = new DrizzleDriverCommentRepository(db)
  const implementRepo = new DrizzleImplementRepository(db)
  const implementAttachmentRepo = new DrizzleAttachmentRepository<
    ImplementAttachment,
    CreateImplementAttachmentInput,
    ListImplementAttachmentsOptions
  >(db, {
    table: implementAttachments,
    idColumn: implementAttachments.id,
    ownerIdColumn: implementAttachments.implementId,
    uploadedAtColumn: implementAttachments.uploadedAt,
    getOwnerId: (options) => options.implementId,
    toInsertValues: (input) => ({
      implementId: input.implementId,
      filename: input.filename,
      originalFilename: input.originalFilename,
      filePath: input.filePath,
      fileSize: input.fileSize,
      contentType: input.contentType,
    }),
  })
  const supplyRepo = new DrizzleSupplyRepository(db)
  const supplyAttachmentRepo = new DrizzleAttachmentRepository<
    SupplyAttachment,
    CreateSupplyAttachmentInput,
    ListSupplyAttachmentsOptions
  >(db, {
    table: supplyAttachments,
    idColumn: supplyAttachments.id,
    ownerIdColumn: supplyAttachments.supplyId,
    uploadedAtColumn: supplyAttachments.uploadedAt,
    getOwnerId: (options) => options.supplyId,
    toInsertValues: (input) => ({
      supplyId: input.supplyId,
      filename: input.filename,
      originalFilename: input.originalFilename,
      filePath: input.filePath,
      fileSize: input.fileSize,
      contentType: input.contentType,
    }),
  })
  const supplyCommentRepo = new DrizzleSupplyCommentRepository(db)

  const getVehicleByPlate = new GetVehicleByPlateUseCase(vehicleRepo)
  const getDriverByCpf = new GetDriverByCpfUseCase(driverRepo)
  const getExpiringCnh = new GetExpiringCnhUseCase(driverRepo)

  return {
    repositories: {
      vehicle: vehicleRepo,
      vehicleAttachment: vehicleAttachmentRepo,
      vehicleComment: vehicleCommentRepo,
      driver: driverRepo,
      driverAttachment: driverAttachmentRepo,
      driverComment: driverCommentRepo,
      implement: implementRepo,
      implementAttachment: implementAttachmentRepo,
      supply: supplyRepo,
      supplyAttachment: supplyAttachmentRepo,
      supplyComment: supplyCommentRepo,
    },
    useCases: {
      createVehicle: new CreateVehicleUseCase(uow, vehicleRepo, eventBus),
      getVehicle: new GetVehicleUseCase(vehicleRepo),
      getVehicleByPlate,
      getVehicleByPlaca: getVehicleByPlate,
      listVehicles: new ListVehiclesUseCase(vehicleRepo),
      updateVehicle: new UpdateVehicleUseCase(uow, vehicleRepo, eventBus),
      deleteVehicle: new DeleteVehicleUseCase(uow, vehicleRepo, eventBus),
      updateDocumentStatus: new UpdateDocumentStatusUseCase(uow, vehicleRepo, eventBus),
      getExpiringDocuments: new GetExpiringDocumentsUseCase(vehicleRepo),
      uploadVehicleAttachment: new UploadVehicleAttachmentUseCase(
        vehicleRepo,
        vehicleAttachmentRepo,
        fileStorage,
        uow,
        eventBus
      ),
      downloadVehicleAttachment: new DownloadVehicleAttachmentUseCase(
        vehicleAttachmentRepo,
        fileStorage
      ),
      deleteVehicleAttachment: new DeleteVehicleAttachmentUseCase(
        vehicleAttachmentRepo,
        fileStorage,
        uow,
        eventBus
      ),
      listVehicleAttachments: new ListVehicleAttachmentsUseCase(vehicleAttachmentRepo),
      createVehicleComment: new CreateVehicleCommentUseCase(vehicleRepo, vehicleCommentRepo),
      listVehicleComments: new ListVehicleCommentsUseCase(vehicleCommentRepo),
      createDriver: new CreateDriverUseCase(uow, driverRepo, eventBus),
      getDriver: new GetDriverUseCase(driverRepo),
      getDriverByCpf,
      getDriverByCPF: getDriverByCpf,
      listDrivers: new ListDriversUseCase(driverRepo),
      updateDriver: new UpdateDriverUseCase(uow, driverRepo, eventBus),
      deleteDriver: new DeleteDriverUseCase(uow, driverRepo, eventBus),
      getExpiringCnh,
      getExpiringCNH: getExpiringCnh,
      uploadDriverAttachment: new UploadDriverAttachmentUseCase(
        driverRepo,
        driverAttachmentRepo,
        fileStorage,
        uow,
        eventBus
      ),
      downloadDriverAttachment: new DownloadDriverAttachmentUseCase(
        driverAttachmentRepo,
        fileStorage
      ),
      deleteDriverAttachment: new DeleteDriverAttachmentUseCase(
        driverAttachmentRepo,
        fileStorage,
        uow,
        eventBus
      ),
      listDriverAttachments: new ListDriverAttachmentsUseCase(driverAttachmentRepo),
      createDriverComment: new CreateDriverCommentUseCase(driverRepo, driverCommentRepo),
      listDriverComments: new ListDriverCommentsUseCase(driverCommentRepo),
      createImplement: new CreateImplementUseCase(uow, implementRepo, eventBus),
      getImplement: new GetImplementUseCase(implementRepo),
      getImplementByChassis: new GetImplementByChassisUseCase(implementRepo),
      listImplements: new ListImplementsUseCase(implementRepo),
      updateImplement: new UpdateImplementUseCase(uow, implementRepo, eventBus),
      deleteImplement: new DeleteImplementUseCase(uow, implementRepo, eventBus),
      getExpiringImplementDocuments: new GetExpiringImplementDocumentsUseCase(implementRepo),
      uploadImplementAttachment: new UploadImplementAttachmentUseCase(
        implementRepo,
        implementAttachmentRepo,
        fileStorage,
        uow,
        eventBus
      ),
      downloadImplementAttachment: new DownloadImplementAttachmentUseCase(
        implementAttachmentRepo,
        fileStorage
      ),
      deleteImplementAttachment: new DeleteImplementAttachmentUseCase(
        implementAttachmentRepo,
        fileStorage,
        uow,
        eventBus
      ),
      listImplementAttachments: new ListImplementAttachmentsUseCase(implementAttachmentRepo),
      createSupplyComment: new CreateSupplyCommentUseCase(supplyRepo, supplyCommentRepo),
      createSupply: new CreateSupplyUseCase(uow, supplyRepo),
      deleteSupply: new DeleteSupplyUseCase(uow, supplyRepo),
      getSupply: new GetSupplyUseCase(supplyRepo),
      downloadSupplyAttachment: new DownloadSupplyAttachmentUseCase(
        supplyAttachmentRepo,
        fileStorage
      ),
      deleteSupplyAttachment: new DeleteSupplyAttachmentUseCase(
        supplyAttachmentRepo,
        fileStorage,
        uow,
        eventBus
      ),
      listSupplyAttachments: new ListSupplyAttachmentsUseCase(supplyAttachmentRepo),
      listSupplyComments: new ListSupplyCommentsUseCase(supplyCommentRepo),
      listSupplies: new ListSuppliesUseCase(supplyRepo),
      uploadSupplyAttachment: new UploadSupplyAttachmentUseCase(
        supplyRepo,
        supplyAttachmentRepo,
        fileStorage,
        uow,
        eventBus
      ),
      updateSupply: new UpdateSupplyUseCase(uow, supplyRepo),
    },
  }
}
