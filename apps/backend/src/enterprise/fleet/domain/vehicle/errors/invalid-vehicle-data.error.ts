import { ValidationError } from '@/shared/errors/domain-error'

export class InvalidVehicleDataError extends ValidationError {
  constructor(message: string) {
    super(message, 'INVALID_VEHICLE_DATA')
    this.name = 'InvalidVehicleDataError'
  }
}
