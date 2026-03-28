import { NotFoundError } from '@/shared/errors/domain-error'

export class SupplyNotFoundError extends NotFoundError {
  constructor(id: number) {
    super('Supply', String(id))
  }
}
