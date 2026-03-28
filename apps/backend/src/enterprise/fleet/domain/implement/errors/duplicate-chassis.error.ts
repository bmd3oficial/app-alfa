import { ConflictError } from '@/shared/errors/domain-error'

export class DuplicateChassisError extends ConflictError {
  constructor(chassi: string) {
    super(`Implement with chassis ${chassi} already exists`)
    this.name = 'DuplicateChassisError'
  }
}
