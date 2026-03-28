import { ConflictError, DomainError, NotFoundError } from '@/shared/errors/domain-error'

export class UserNotFoundError extends NotFoundError {
  constructor(userId: string) {
    super('User', userId)
  }
}

export class UserEmailAlreadyExistsError extends ConflictError {
  constructor(email: string) {
    super(`User with email ${email} already exists`)
  }
}

export class InvalidUserDataError extends DomainError {
  constructor(message: string) {
    super(message, 'INVALID_USER_DATA')
  }
}
