import type { TransactionContext } from '@/shared/domain/unit-of-work'
import type { Measurement, MeasurementStatus, MeasurementWithRelations } from './measurement.entity'

/**
 * Options for paginated queries.
 */
export interface MeasurementQueryOptions {
  limit?: number
  offset?: number
}

/**
 * Options for filtering and paginating measurement lists.
 */
export interface ListMeasurementsOptions {
  limit?: number
  offset?: number
  status?: MeasurementStatus
  client?: string // ilike search on client name
  driver?: string // ilike search on driver name
  search?: string // ilike search on ticket, client, and driver
  contractDateFrom?: string // YYYY-MM-DD format
  contractDateTo?: string // YYYY-MM-DD format
}

/**
 * Input for creating a new measurement.
 */
export interface CreateMeasurementInput {
  contractId: number | null
  userId: string
  driverId?: number | null
  client: string
  driver: string
  plate: string
  contractDate: string
  time?: string | null
  ticket?: string | null
  netWeight?: string | null
  finalDisposition?: string | null
  tipoMedicao?: string | null
  kmInicial?: string | null
  kmFinal?: string | null
  custoViagem?: string | null
  amountToPay: string
  aliquot: string
  iss: string
  ir: string
  pricePerTon?: string | null
  issRate?: string | null
  irRate?: string | null
  observations?: string | null
  status?: MeasurementStatus
}

/**
 * Input for updating an existing measurement.
 */
export interface UpdateMeasurementInput {
  contractId?: number | null
  driverId?: number | null
  client?: string
  driver?: string
  plate?: string
  contractDate?: string
  time?: string | null
  ticket?: string | null
  netWeight?: string | null
  finalDisposition?: string | null
  tipoMedicao?: string | null
  kmInicial?: string | null
  kmFinal?: string | null
  custoViagem?: string | null
  amountToPay?: string
  aliquot?: string
  iss?: string
  ir?: string
  pricePerTon?: string | null
  issRate?: string | null
  irRate?: string | null
  observations?: string | null
  status?: MeasurementStatus
}

/**
 * Unique driver info for dropdown lists.
 */
export interface UniqueDriver {
  driverId: number | null
  driver: string
}

/**
 * Unique value (plate or client) for dropdown lists.
 */
export interface UniqueValue {
  value: string
}

/**
 * Measurement repository port (interface).
 * Implementations (adapters) provide the actual database operations.
 */
export interface MeasurementRepository {
  // Basic queries
  /**
   * Find a measurement by ID without relations.
   */
  findById(id: number): Promise<Measurement | null>

  /**
   * Find a measurement by ID with contract and attachments eagerly loaded.
   */
  findByIdWithRelations(id: number): Promise<MeasurementWithRelations | null>

  /**
   * Find all measurements with optional pagination.
   */
  findAll(options?: MeasurementQueryOptions): Promise<Measurement[]>

  /**
   * Find all measurements with filtering options.
   * Supports filtering by status, client name, driver name, and date range.
   * Results are ordered by createdAt DESC with pagination.
   */
  findAllWithFilters(options?: ListMeasurementsOptions): Promise<Measurement[]>

  /**
   * Count measurements matching the filter criteria.
   * Used for pagination total count.
   */
  count(options?: Omit<ListMeasurementsOptions, 'limit' | 'offset'>): Promise<number>

  // Specialized queries (for future phases)
  /**
   * Find all measurements for a specific contract.
   * Results are ordered by createdAt DESC with default limit of 100.
   */
  findByContractId(contractId: number, options?: MeasurementQueryOptions): Promise<Measurement[]>

  /**
   * Find all measurements for a specific driver.
   * Results are ordered by createdAt DESC with default limit of 100.
   */
  findByDriverId(driverId: number, options?: MeasurementQueryOptions): Promise<Measurement[]>

  /**
   * Find all measurements created by a specific user.
   * Results are ordered by createdAt DESC with default limit of 100.
   */
  findByUserId(userId: string, options?: MeasurementQueryOptions): Promise<Measurement[]>

  // Write operations
  /**
   * Create a new measurement.
   */
  create(input: CreateMeasurementInput): Promise<Measurement>

  /**
   * Update an existing measurement.
   */
  update(id: number, input: UpdateMeasurementInput): Promise<Measurement | null>

  /**
   * Delete a measurement by ID.
   */
  delete(id: number): Promise<boolean>

  // Aggregation queries for dropdowns
  /**
   * Get unique drivers from measurements.
   */
  findUniqueDrivers(): Promise<UniqueDriver[]>

  /**
   * Get unique plates from measurements.
   */
  findUniquePlates(): Promise<UniqueValue[]>

  /**
   * Get unique clients from measurements.
   */
  findUniqueClients(): Promise<UniqueValue[]>

  // Transactional methods
  /**
   * Find a measurement by ID within a transaction context.
   */
  txFindById(ctx: TransactionContext, id: number): Promise<Measurement | null>

  /**
   * Find a measurement by ID with relations within a transaction context.
   */
  txFindByIdWithRelations(
    ctx: TransactionContext,
    id: number
  ): Promise<MeasurementWithRelations | null>

  /**
   * Create a new measurement within a transaction context.
   */
  txCreate(ctx: TransactionContext, input: CreateMeasurementInput): Promise<Measurement>

  /**
   * Update an existing measurement within a transaction context.
   */
  txUpdate(
    ctx: TransactionContext,
    id: number,
    input: UpdateMeasurementInput
  ): Promise<Measurement | null>

  /**
   * Delete a measurement within a transaction context.
   */
  txDelete(ctx: TransactionContext, id: number): Promise<boolean>

  /**
   * Delete multiple measurements within a transaction context.
   */
  txDeleteMany(ctx: TransactionContext, ids: number[]): Promise<number[]>
}
