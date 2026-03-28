import { ConflictError } from '@/shared/errors/domain-error'

export class DuplicateCpfError extends ConflictError {
  constructor(cpf: string) {
    super(`Driver with CPF ${cpf} is already registered`)
    this.name = 'DuplicateCpfError'
  }
}

export { DuplicateCpfError as DuplicateCPFError }
