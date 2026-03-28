import { DomainError, ValidationError } from '@/shared/errors/domain-error'

/**
 * Error thrown when the contract unit type is not supported for calculation.
 */
export class InvalidContractTypeError extends DomainError {
  constructor(unitType: string) {
    super(`Tipo de contrato inválido: ${unitType}`, 'INVALID_CONTRACT_TYPE')
    this.name = 'InvalidContractTypeError'
  }
}

/**
 * Error thrown when a required field is missing for calculation.
 */
export class MissingCalculationDataError extends ValidationError {
  constructor(field: string, contractType: string) {
    super(`Campo obrigatório ausente para cálculo ${contractType}: ${field}`, field)
    this.name = 'MissingCalculationDataError'
  }
}

/**
 * Error thrown when the calculated distance is negative (km_final < km_inicial).
 */
export class NegativeDistanceError extends ValidationError {
  constructor(kmInicial: string, kmFinal: string) {
    super(`Distância negativa: km_final (${kmFinal}) < km_inicial (${kmInicial})`, 'kmFinal')
    this.name = 'NegativeDistanceError'
  }
}
