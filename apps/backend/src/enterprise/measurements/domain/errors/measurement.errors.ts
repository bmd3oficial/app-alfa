import { NotFoundError } from '@/shared/errors/domain-error'

/**
 * Error thrown when a measurement is not found by ID.
 */
export class MeasurementNotFoundError extends NotFoundError {
  constructor(measurementId: number | string) {
    super('Measurement', String(measurementId))
    this.name = 'MeasurementNotFoundError'
  }
}
