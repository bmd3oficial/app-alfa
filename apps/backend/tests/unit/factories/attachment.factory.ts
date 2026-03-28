import type {
  Attachment,
  CreateAttachmentInput,
  ListAttachmentsOptions,
} from '@/shared/domain/attachments'

/**
 * Test attachment entity that extends the base Attachment.
 * Used for testing the generic attachment system.
 */
export interface TestAttachment extends Attachment {
  ownerId: number
}

/**
 * Test create input that extends the base CreateAttachmentInput.
 */
export interface TestCreateAttachmentInput extends CreateAttachmentInput {
  ownerId: number
}

/**
 * Test list options that extends the base ListAttachmentsOptions.
 */
export interface TestListAttachmentsOptions extends ListAttachmentsOptions {
  ownerId: number
}

let idCounter = 1

/**
 * Resets the factory counter.
 */
export function resetAttachmentFactory(): void {
  idCounter = 1
}

/**
 * Creates a test attachment with default values.
 */
export function createTestAttachment(overrides: Partial<TestAttachment> = {}): TestAttachment {
  const now = new Date()
  return {
    id: idCounter++,
    ownerId: 1,
    filename: 'test-file-uuid.pdf',
    originalFilename: 'document.pdf',
    filePath: '/uploads/test/test-file-uuid.pdf',
    fileSize: 1024,
    contentType: 'application/pdf',
    uploadedAt: now,
    ...overrides,
  }
}

/**
 * Creates a test create input with default values.
 */
export function createTestAttachmentInput(
  overrides: Partial<TestCreateAttachmentInput> = {}
): TestCreateAttachmentInput {
  return {
    ownerId: 1,
    filename: 'test-file-uuid.pdf',
    originalFilename: 'document.pdf',
    filePath: '/uploads/test/test-file-uuid.pdf',
    fileSize: 1024,
    contentType: 'application/pdf',
    ...overrides,
  }
}
