import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { DocumentStatus } from './value-objects/document-status.vo'
import type { CreateVehicleData, UpdateVehicleData, Vehicle } from './vehicle.entity'

export interface VehicleFilters {
  type?: string
  category?: string
  ipvaStatus?: DocumentStatus
  anttStatus?: DocumentStatus
  tachographStatus?: DocumentStatus
  includeDeleted?: boolean
  limit?: number
  offset?: number
}

export interface VehicleWithExpiringDoc {
  vehicle: Vehicle
  documentType: 'ipva' | 'antt' | 'tacografo'
  validUntil: Date
  daysUntilExpiration: number
}

export interface VehicleRepository {
  // CRUD
  findById(id: string): Promise<Vehicle | null>
  findByPlate(plate: string): Promise<Vehicle | null>
  findMany(filters?: VehicleFilters): Promise<Vehicle[]>
  create(data: CreateVehicleData): Promise<Vehicle>
  update(id: string, data: UpdateVehicleData): Promise<Vehicle>
  delete(id: string): Promise<void>

  // Queries especializadas
  findExpiringDocuments(daysUntilExpiration: number): Promise<VehicleWithExpiringDoc[]>
  findByStatus(
    documentType: 'ipva' | 'antt' | 'tacografo',
    status: DocumentStatus
  ): Promise<Vehicle[]>

  // Transacionais
  txFindById(ctx: TransactionContext, id: string): Promise<Vehicle | null>
  txFindByPlate(ctx: TransactionContext, plate: string): Promise<Vehicle | null>
  txCreate(ctx: TransactionContext, data: CreateVehicleData): Promise<Vehicle>
  txUpdate(ctx: TransactionContext, id: string, data: UpdateVehicleData): Promise<Vehicle>
  txDelete(ctx: TransactionContext, id: string): Promise<void>
}
