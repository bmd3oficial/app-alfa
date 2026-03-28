import { mock } from 'bun:test'
import type { MeasurementAttachment } from '@/enterprise/measurements/domain/measurement.entity'
import type {
  CreateAttachmentInput,
  MeasurementAttachmentRepository,
} from '@/enterprise/measurements/domain/measurement-attachment.repository'
import type { TransactionContext } from '@/shared/domain/unit-of-work'

/**
 * Creates a mock MeasurementAttachmentRepository for unit testing.
 */
export function createMockMeasurementAttachmentRepository(): MeasurementAttachmentRepository & {
  _reset: () => void
  _setFindByIdResult: (attachment: MeasurementAttachment | null) => void
  _setFindByMeasurementIdResult: (attachments: MeasurementAttachment[]) => void
  _setCreateResult: (attachment: MeasurementAttachment) => void
  _setDeleteResult: (success: boolean) => void
  _setTxFindByIdResult: (attachment: MeasurementAttachment | null) => void
  _setTxCreateResult: (attachment: MeasurementAttachment) => void
  _setTxDeleteResult: (success: boolean) => void
} {
  let findByIdResult: MeasurementAttachment | null = null
  let findByMeasurementIdResult: MeasurementAttachment[] = []
  let createResult: MeasurementAttachment | null = null
  let deleteResult = false
  let txFindByIdResult: MeasurementAttachment | null = null
  let txCreateResult: MeasurementAttachment | null = null
  let txDeleteResult = false

  const mockRepo: MeasurementAttachmentRepository = {
    findById: mock(async (_id: number) => findByIdResult),
    findByMeasurementId: mock(async (_measurementId: number) => findByMeasurementIdResult),
    create: mock(async (_input: CreateAttachmentInput) => {
      if (!createResult) throw new Error('createResult not set in mock')
      return createResult
    }),
    delete: mock(async (_id: number) => deleteResult),
    txFindById: mock(async (_ctx: TransactionContext, _id: number) => txFindByIdResult),
    txCreate: mock(async (_ctx: TransactionContext, _input: CreateAttachmentInput) => {
      if (!txCreateResult) throw new Error('txCreateResult not set in mock')
      return txCreateResult
    }),
    txDelete: mock(async (_ctx: TransactionContext, _id: number) => txDeleteResult),
  }

  return {
    ...mockRepo,
    _reset: () => {
      findByIdResult = null
      findByMeasurementIdResult = []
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
    _setFindByIdResult: (attachment: MeasurementAttachment | null) => {
      findByIdResult = attachment
    },
    _setFindByMeasurementIdResult: (attachments: MeasurementAttachment[]) => {
      findByMeasurementIdResult = attachments
    },
    _setCreateResult: (attachment: MeasurementAttachment) => {
      createResult = attachment
    },
    _setDeleteResult: (success: boolean) => {
      deleteResult = success
    },
    _setTxFindByIdResult: (attachment: MeasurementAttachment | null) => {
      txFindByIdResult = attachment
    },
    _setTxCreateResult: (attachment: MeasurementAttachment) => {
      txCreateResult = attachment
    },
    _setTxDeleteResult: (success: boolean) => {
      txDeleteResult = success
    },
  }
}
