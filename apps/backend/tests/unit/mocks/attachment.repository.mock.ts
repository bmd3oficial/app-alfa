import { mock } from 'bun:test'
import type {
  Attachment,
  AttachmentRepository,
  CreateAttachmentInput,
  ListAttachmentsOptions,
  ListAttachmentsResult,
} from '@/shared/domain/attachments'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

/**
 * Creates a mock AttachmentRepository with configurable results.
 * Works with any attachment type that extends the base Attachment interface.
 */
export function createMockAttachmentRepository<
  TAttachment extends Attachment,
  TCreateInput extends CreateAttachmentInput,
  TListOptions extends ListAttachmentsOptions,
>(): AttachmentRepository<TAttachment, TCreateInput, TListOptions> & {
  _reset: () => void
  _setFindByIdResult: (attachment: TAttachment | null) => void
  _setFindByOwnerResult: (result: ListAttachmentsResult<TAttachment>) => void
  _setCountByOwnerResult: (count: number) => void
  _setCreateResult: (attachment: TAttachment) => void
  _setDeleteResult: (deleted: boolean) => void
  _setTxFindByIdResult: (attachment: TAttachment | null) => void
  _setTxCreateResult: (attachment: TAttachment) => void
  _setTxDeleteResult: (deleted: boolean) => void
} {
  let findByIdResult: TAttachment | null = null
  let findByOwnerResult: ListAttachmentsResult<TAttachment> = { attachments: [], total: 0 }
  let countByOwnerResult = 0
  let createResult: TAttachment | null = null
  let deleteResult = false

  let txFindByIdResult: TAttachment | null = null
  let txCreateResult: TAttachment | null = null
  let txDeleteResult = false

  const mockRepo: AttachmentRepository<TAttachment, TCreateInput, TListOptions> = {
    findById: mock(async (_id: number) => findByIdResult),
    findByOwner: mock(async (_options: TListOptions) => findByOwnerResult),
    countByOwner: mock(async (_ownerId: number) => countByOwnerResult),
    create: mock(async (_input: TCreateInput) => {
      if (!createResult) throw new Error('createResult not set in mock')
      return createResult
    }),
    delete: mock(async (_id: number) => deleteResult),

    txFindById: mock(async (_ctx: TransactionContext, _id: number) => txFindByIdResult),
    txCreate: mock(async (_ctx: TransactionContext, _input: TCreateInput) => {
      if (!txCreateResult) throw new Error('txCreateResult not set in mock')
      return txCreateResult
    }),
    txDelete: mock(async (_ctx: TransactionContext, _id: number) => txDeleteResult),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByOwnerResult = { attachments: [], total: 0 }
      countByOwnerResult = 0
      createResult = null
      deleteResult = false
      txFindByIdResult = null
      txCreateResult = null
      txDeleteResult = false

      Object.values(mockRepo).forEach((method) => {
        if (typeof method === 'function' && 'mockClear' in method) {
          ;(method as ReturnType<typeof mock>).mockClear()
        }
      })
    },
    _setFindByIdResult: (attachment: TAttachment | null) => {
      findByIdResult = attachment
    },
    _setFindByOwnerResult: (result: ListAttachmentsResult<TAttachment>) => {
      findByOwnerResult = result
    },
    _setCountByOwnerResult: (count: number) => {
      countByOwnerResult = count
    },
    _setCreateResult: (attachment: TAttachment) => {
      createResult = attachment
    },
    _setDeleteResult: (deleted: boolean) => {
      deleteResult = deleted
    },
    _setTxFindByIdResult: (attachment: TAttachment | null) => {
      txFindByIdResult = attachment
    },
    _setTxCreateResult: (attachment: TAttachment) => {
      txCreateResult = attachment
    },
    _setTxDeleteResult: (deleted: boolean) => {
      txDeleteResult = deleted
    },
  }
}
