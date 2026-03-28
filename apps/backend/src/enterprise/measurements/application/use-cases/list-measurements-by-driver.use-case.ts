import type { Measurement } from '../../domain/measurement.entity'
import type {
  MeasurementQueryOptions,
  MeasurementRepository,
} from '../../domain/measurement.repository'

/**
 * Input for listing measurements by driver ID.
 */
export interface ListMeasurementsByDriverInput {
  driverId: number
  limit?: number
  offset?: number
}

/**
 * Result of listing measurements by driver.
 */
export interface ListMeasurementsByDriverResult {
  measurements: Measurement[]
}

/**
 * Use case for listing measurements by driver.
 * Returns all measurements for a specific driver.
 */
export class ListMeasurementsByDriverUseCase {
  constructor(private readonly measurementRepository: MeasurementRepository) {}

  async execute(input: ListMeasurementsByDriverInput): Promise<ListMeasurementsByDriverResult> {
    const options: MeasurementQueryOptions = {
      limit: input.limit,
      offset: input.offset,
    }

    const measurements = await this.measurementRepository.findByDriverId(input.driverId, options)

    return { measurements }
  }
}
