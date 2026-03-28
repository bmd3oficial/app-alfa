import { NotFoundError } from '@/shared/errors/domain-error'

export class NotificationNotFoundError extends NotFoundError {
  constructor(id: number) {
    super('Notification', id.toString())
  }
}
