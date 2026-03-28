import { MeasurementNotFoundError } from '../../domain/errors/measurement.errors'
import type { Measurement, MeasurementWithRelations } from '../../domain/measurement.entity'
import type { MeasurementRepository } from '../../domain/measurement.repository'

/**
 * Input for GetMeasurementUseCase.
 */
export interface GetMeasurementInput {
  measurementId: number
  includeRelations?: boolean
}

/**
 * Use case to retrieve a single measurement by ID.
 * Optionally includes related contract and attachments.
 */
export class GetMeasurementUseCase {
  constructor(private readonly measurementRepository: MeasurementRepository) {}

  async execute(input: GetMeasurementInput): Promise<Measurement | MeasurementWithRelations> {
    const measurement = input.includeRelations
      ? await this.measurementRepository.findByIdWithRelations(input.measurementId)
      : await this.measurementRepository.findById(input.measurementId)

    if (!measurement) {
      throw new MeasurementNotFoundError(input.measurementId)
    }

    return measurement
  }
}
