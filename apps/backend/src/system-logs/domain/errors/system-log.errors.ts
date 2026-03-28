import { NotFoundError, ValidationError } from '@/shared/errors/domain-error'

export class SystemLogNotFoundError extends NotFoundError {
  constructor(id: number) {
    super('SystemLog', id.toString())
  }
}

export class InvalidCleanupDaysError extends ValidationError {
  constructor(days: number) {
    super(`Cleanup days must be a positive integer, got: ${days}`, 'olderThanDays')
  }
}
