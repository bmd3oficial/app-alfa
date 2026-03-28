import { ValidationError } from '@/shared/errors/domain-error'

export class ExpiredCnhError extends ValidationError {
  constructor(cnh: string, validUntil: Date) {
    super(`CNH ${cnh} expired on ${validUntil.toLocaleDateString('en-US')}`, 'EXPIRED_CNH')
    this.name = 'ExpiredCnhError'
  }
}

export { ExpiredCnhError as ExpiredCNHError }
