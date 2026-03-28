import { createDomainEvent, type DomainEvent } from '@/shared/domain/events/domain-event'

export interface ContractCreatedPayload {
  contractId: number
  contractNumber: string | null
  title: string
  clientId: number
  userId: string
}

export interface ContractUpdatedPayload {
  contractId: number
  changes: Record<string, unknown>
  userId: string
}

export interface ContractDeletedPayload {
  contractId: number
  contractNumber: string | null
  userId: string
}

export interface ContractAttachmentUploadedPayload {
  contractId: number
  attachmentId: number
  filename: string
  userId: string
}

export interface ContractAttachmentDeletedPayload {
  contractId: number
  attachmentId: number
  filename: string
  userId: string
}

export const CONTRACT_CREATED_EVENT = 'contract.created'
export const CONTRACT_UPDATED_EVENT = 'contract.updated'
export const CONTRACT_DELETED_EVENT = 'contract.deleted'
export const CONTRACT_ATTACHMENT_UPLOADED_EVENT = 'contract.attachment.uploaded'
export const CONTRACT_ATTACHMENT_DELETED_EVENT = 'contract.attachment.deleted'

export function createContractCreatedEvent(payload: ContractCreatedPayload): DomainEvent {
  return createDomainEvent(CONTRACT_CREATED_EVENT, String(payload.contractId), payload)
}

export function createContractUpdatedEvent(payload: ContractUpdatedPayload): DomainEvent {
  return createDomainEvent(CONTRACT_UPDATED_EVENT, String(payload.contractId), payload)
}

export function createContractDeletedEvent(payload: ContractDeletedPayload): DomainEvent {
  return createDomainEvent(CONTRACT_DELETED_EVENT, String(payload.contractId), payload)
}

export function createContractAttachmentUploadedEvent(
  payload: ContractAttachmentUploadedPayload
): DomainEvent {
  return createDomainEvent(CONTRACT_ATTACHMENT_UPLOADED_EVENT, String(payload.contractId), payload)
}

export function createContractAttachmentDeletedEvent(
  payload: ContractAttachmentDeletedPayload
): DomainEvent {
  return createDomainEvent(CONTRACT_ATTACHMENT_DELETED_EVENT, String(payload.contractId), payload)
}
