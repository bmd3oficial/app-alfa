import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface SupplierCreatedPayload {
  supplierId: number
  companyName: string | null
  document: string | null
}

export const SUPPLIER_CREATED_EVENT = 'supplier.created'

export function createSupplierCreatedEvent(payload: SupplierCreatedPayload): DomainEvent {
  return createDomainEvent(SUPPLIER_CREATED_EVENT, String(payload.supplierId), payload)
}
