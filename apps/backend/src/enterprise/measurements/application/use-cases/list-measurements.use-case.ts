import { ValidationError } from '@/shared/errors/domain-error'
import type { Measurement, MeasurementStatus } from '../../domain/measurement.entity'
import type { MeasurementRepository } from '../../domain/measurement.repository'

/**
 * Input for ListMeasurementsUseCase.
 */
export interface ListMeasurementsInput {
  limit?: number
  offset?: number
  status?: MeasurementStatus
  client?: string
  driver?: string
  search?: string
  contractDateFrom?: string
  contractDateTo?: string
}

/**
 * Output for ListMeasurementsUseCase.
 */
export interface ListMeasurementsOutput {
  measurements: Measurement[]
  total: number
}

/**
 * Use case to list measurements with optional filters and pagination.
 * Supports filtering by status, client name, driver name, and date range.
 */
export class ListMeasurementsUseCase {
  constructor(private readonly measurementRepository: MeasurementRepository) {}

  async execute(input: ListMeasurementsInput): Promise<ListMeasurementsOutput> {
    // Validate date range: from must be before or equal to to
    if (input.contractDateFrom && input.contractDateTo) {
      if (input.contractDateFrom > input.contractDateTo) {
        throw new ValidationError(
          'contractDateFrom must be before or equal to contractDateTo',
          'contractDateFrom'
        )
      }
    }

    const [measurements, total] = await Promise.all([
      this.measurementRepository.findAllWithFilters({
        limit: input.limit,
        offset: input.offset,
        status: input.status,
        client: input.client,
        driver: input.driver,
        search: input.search,
        contractDateFrom: input.contractDateFrom,
        contractDateTo: input.contractDateTo,
      }),
      this.measurementRepository.count({
        status: input.status,
        client: input.client,
        driver: input.driver,
        search: input.search,
        contractDateFrom: input.contractDateFrom,
        contractDateTo: input.contractDateTo,
      }),
    ])

    return { measurements, total }
  }
}
