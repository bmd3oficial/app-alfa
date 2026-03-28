import { ConflictError, NotFoundError, ValidationError } from '@/shared/errors/domain-error'
import type { OperationStatus } from '../operation.entity'

export class OperationNotFoundError extends NotFoundError {
  constructor(id: number) {
    super('Operation', String(id))
  }
}

export class InvalidOperationStatusTransitionError extends ValidationError {
  constructor(from: OperationStatus, to: OperationStatus) {
    super(`Invalid status transition from '${from}' to '${to}'`, 'status')
  }
}

export class OperationAlreadyCancelledError extends ConflictError {
  constructor(id: number) {
    super(`Operation ${id} is already cancelled`)
  }
}

export class OperationAlreadyCompletedError extends ConflictError {
  constructor(id: number) {
    super(`Operation ${id} is already completed`)
  }
}
