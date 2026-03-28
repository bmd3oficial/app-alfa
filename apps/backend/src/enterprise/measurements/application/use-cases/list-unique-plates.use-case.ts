import type { MeasurementRepository, UniqueValue } from '../../domain/measurement.repository'

/**
 * Result of listing unique plates.
 */
export interface ListUniquePlatesResult {
  plates: UniqueValue[]
}

/**
 * Use case for listing unique plates from measurements.
 * Returns distinct plate values for dropdown lists.
 */
export class ListUniquePlatesUseCase {
  constructor(private readonly measurementRepository: MeasurementRepository) {}

  async execute(): Promise<ListUniquePlatesResult> {
    const plates = await this.measurementRepository.findUniquePlates()
    return { plates }
  }
}
