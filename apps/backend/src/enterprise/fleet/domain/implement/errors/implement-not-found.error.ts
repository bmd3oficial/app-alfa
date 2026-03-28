import { NotFoundError } from '@/shared/errors/domain-error'

export class ImplementNotFoundError extends NotFoundError {
  constructor(implementId: string) {
    super(`Implement with ID ${implementId} not found`, 'IMPLEMENT_NOT_FOUND')
  }
}
