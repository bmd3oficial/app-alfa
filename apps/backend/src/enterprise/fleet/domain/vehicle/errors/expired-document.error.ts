import { ValidationError } from '@/shared/errors/domain-error'

export class ExpiredDocumentError extends ValidationError {
  constructor(documentType: string, vehicleId: string) {
    super(
      `Document ${documentType} for vehicle ${vehicleId} is expired`,
      documentType // field parameter, not code
    )
    this.name = 'ExpiredDocumentError'
  }
}
