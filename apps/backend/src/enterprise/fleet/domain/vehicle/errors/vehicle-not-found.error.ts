import { NotFoundError } from '@/shared/errors/domain-error'

export class VehicleNotFoundError extends NotFoundError {
  constructor(vehicleId: string) {
    super('Vehicle', vehicleId)
    this.name = 'VehicleNotFoundError'
  }
}
