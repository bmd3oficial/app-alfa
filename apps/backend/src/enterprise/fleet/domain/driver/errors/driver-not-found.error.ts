import { NotFoundError } from '@/shared/errors/domain-error'

export class DriverNotFoundError extends NotFoundError {
  constructor(driverId: string) {
    super('Driver', driverId)
    this.name = 'DriverNotFoundError'
  }
}
