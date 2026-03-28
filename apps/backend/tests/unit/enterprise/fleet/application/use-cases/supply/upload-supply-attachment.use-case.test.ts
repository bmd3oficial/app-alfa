import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { UploadSupplyAttachmentUseCase } from '@/enterprise/fleet/application/use-cases/supply/upload-supply-attachment.use-case'
import type { Supply } from '@/enterprise/fleet/domain/supply/supply.entity'
import type { SupplyRepository } from '@/enterprise/fleet/domain/supply/supply.repository'
import type {
  CreateSupplyAttachmentInput,
  ListSupplyAttachmentsOptions,
  SupplyAttachment,
} from '@/enterprise/fleet/domain/supply/supply-attachment.entity'
import { NotFoundError } from '@/shared/errors/domain-error'
import { createMockAttachmentRepository } from '../../../../../mocks/attachment.repository.mock'
import { createMockEventBus } from '../../../../../mocks/event-bus.mock'
import { createMockFileStorage } from '../../../../../mocks/file-storage.mock'
import { createMockUnitOfWork } from '../../../../../mocks/unit-of-work.mock'

describe('UploadSupplyAttachmentUseCase (Unit)', () => {
  let useCase: UploadSupplyAttachmentUseCase
  let mockSupplyRepository: SupplyRepository
  let mockAttachmentRepository: ReturnType<
    typeof createMockAttachmentRepository<
      SupplyAttachment,
      CreateSupplyAttachmentInput,
      ListSupplyAttachmentsOptions
    >
  >
  let mockFileStorage: ReturnType<typeof createMockFileStorage>
  let mockEventBus: ReturnType<typeof createMockEventBus>
  let mockUow: ReturnType<typeof createMockUnitOfWork>

  const existingSupply: Supply = {
    id: 10,
    fornecedor: 'Posto Centro',
    dataHora: new Date('2026-02-11T08:00:00.000Z'),
    placa: 'ABC-1234',
    motorista: 'João',
    km: '1200',
    cliente: 'Cliente A',
    costCenterId: 'CC-01',
    anexos: null,
    observacoes: null,
    status: 'Ativo',
    createdAt: new Date('2026-02-11T08:00:00.000Z'),
    updatedAt: new Date('2026-02-11T08:00:00.000Z'),
  }

  beforeEach(() => {
    mockSupplyRepository = {
      findById: mock(async () => existingSupply),
      txFindById: mock(async () => existingSupply),
    } as unknown as SupplyRepository

    mockAttachmentRepository = createMockAttachmentRepository()
    mockFileStorage = createMockFileStorage()
    mockEventBus = createMockEventBus()
    mockUow = createMockUnitOfWork()

    useCase = new UploadSupplyAttachmentUseCase(
      mockSupplyRepository,
      mockAttachmentRepository,
      mockFileStorage,
      mockUow,
      mockEventBus
    )
  })

  it('should upload attachment when supply exists', async () => {
    const expectedAttachment: SupplyAttachment = {
      id: 1,
      supplyId: 10,
      filename: 'test-file-uuid.pdf',
      originalFilename: 'document.pdf',
      filePath: '/uploads/supplies/test-file-uuid.pdf',
      fileSize: 1024,
      contentType: 'application/pdf',
      uploadedAt: new Date('2026-02-11T08:00:00.000Z'),
    }

    mockAttachmentRepository._setTxCreateResult(expectedAttachment)
    const file = new Blob(['test-content'], { type: 'application/pdf' })

    const result = await useCase.execute({
      supplyId: 10,
      file,
      description: 'nota fiscal',
    })

    expect(result).toEqual(expectedAttachment)
    expect(mockSupplyRepository.findById).toHaveBeenCalledWith(10)
    expect(mockSupplyRepository.txFindById).toHaveBeenCalled()
    expect(mockFileStorage.upload).toHaveBeenCalledWith(file, 'supplies')
    expect(mockUow._getTransactionCount()).toBe(1)
  })

  it('should throw NotFoundError when supply does not exist', async () => {
    mockSupplyRepository.findById = mock(async () => null)

    const file = new Blob(['test-content'], { type: 'application/pdf' })

    await expect(
      useCase.execute({
        supplyId: 999,
        file,
      })
    ).rejects.toThrow(NotFoundError)

    expect(mockFileStorage.upload).not.toHaveBeenCalled()
    expect(mockAttachmentRepository.txCreate).not.toHaveBeenCalled()
  })
})
