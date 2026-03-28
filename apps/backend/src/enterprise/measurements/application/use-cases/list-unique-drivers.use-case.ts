import type { MeasurementRepository, UniqueDriver } from '../../domain/measurement.repository'

/**
 * Result of listing unique drivers.
 */
export interface ListUniqueDriversResult {
  drivers: UniqueDriver[]
}

/**
 * Use case for listing unique drivers from measurements.
 * Returns distinct driver names and their IDs for dropdown lists.
 */
export class ListUniqueDriversUseCase {
  constructor(private readonly measurementRepository: MeasurementRepository) {}

  async execute(): Promise<ListUniqueDriversResult> {
    const drivers = await this.measurementRepository.findUniqueDrivers()
    return { drivers }
  }
}
