import { ConflictError } from '@/shared/errors/domain-error'

export class DuplicatePlacaError extends ConflictError {
  constructor(placa: string) {
    super(`Vehicle with placa ${placa} already exists`)
    this.name = 'DuplicatePlacaError'
  }
}
