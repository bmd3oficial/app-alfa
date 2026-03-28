import type {
  Account,
  AccountAttachment,
  AccountStatus,
  AccountType,
} from '@/enterprise/finance/domain/account.entity'

let counter = 0

export function resetAccountFactory() {
  counter = 0
}

export function createAccount(overrides?: Partial<Account>): Account {
  counter++
  const now = new Date()
  return {
    id: overrides?.id ?? counter,
    transactionType: overrides?.transactionType ?? `Transaction ${counter}`,
    responsible: overrides?.responsible ?? `Responsible ${counter}`,
    value: overrides?.value ?? '1000.00',
    dueDate: overrides?.dueDate ?? new Date('2026-03-15'),
    provider: overrides?.provider ?? `Provider ${counter}`,
    accountType: overrides?.accountType ?? ('pagar' as AccountType),
    status: overrides?.status ?? ('Pendente' as AccountStatus),
    paymentDate: overrides?.paymentDate ?? null,
    paymentAccount: overrides?.paymentAccount ?? null,
    interest: overrides?.interest ?? null,
    fine: overrides?.fine ?? null,
    discount: overrides?.discount ?? null,
    amountPaid: overrides?.amountPaid ?? null,
    description: overrides?.description ?? null,
    paymentMethod: overrides?.paymentMethod ?? null,
    referenceNumber: overrides?.referenceNumber ?? null,
    category: overrides?.category ?? null,
    costCenter: overrides?.costCenter ?? null,
    installments: overrides?.installments ?? null,
    userId: overrides?.userId ?? `user-${counter}`,
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
    paidAt: overrides?.paidAt ?? null,
  }
}

let attachmentCounter = 0

export function resetAttachmentFactory() {
  attachmentCounter = 0
}

export function createAccountAttachment(overrides?: Partial<AccountAttachment>): AccountAttachment {
  attachmentCounter++
  return {
    id: overrides?.id ?? attachmentCounter,
    accountId: overrides?.accountId ?? 1,
    filename: overrides?.filename ?? `file-${attachmentCounter}.pdf`,
    originalFilename: overrides?.originalFilename ?? `original-${attachmentCounter}.pdf`,
    filePath: overrides?.filePath ?? `/uploads/finance/file-${attachmentCounter}.pdf`,
    fileSize: overrides && 'fileSize' in overrides ? overrides.fileSize! : 1024,
    contentType:
      overrides && 'contentType' in overrides ? overrides.contentType! : 'application/pdf',
    uploadedAt: overrides?.uploadedAt ?? new Date(),
  }
}
