import { ConflictError } from '@/shared/errors/domain-error'

export class DuplicatePlacaError extends ConflictError {
  constructor(placa: string) {
    super(`Implement with placa ${placa} already exists`)
    this.name = 'DuplicatePlacaError'
  }
}
