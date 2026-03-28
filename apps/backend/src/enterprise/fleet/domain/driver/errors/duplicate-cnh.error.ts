import { ConflictError } from '@/shared/errors/domain-error'

export class DuplicateCnhError extends ConflictError {
  constructor(cnh: string) {
    super(`Driver with CNH ${cnh} is already registered`)
    this.name = 'DuplicateCnhError'
  }
}

export { DuplicateCnhError as DuplicateCNHError }
