import { mock } from 'bun:test'
import type { FileStorageService, UploadResult } from '@/shared/infra/services/file-storage.service'

/**
 * Default upload result for testing.
 */
export const DEFAULT_UPLOAD_RESULT: UploadResult = {
  filename: 'test-file-uuid.pdf',
  originalFilename: 'document.pdf',
  filePath: '/uploads/test-subdirectory/test-file-uuid.pdf',
  fileSize: 1024,
  contentType: 'application/pdf',
}

/**
 * Creates a mock FileStorageService with configurable results.
 */
export function createMockFileStorage(): FileStorageService & {
  _reset: () => void
  _setUploadResult: (result: UploadResult) => void
  _setReadFileResult: (buffer: Buffer) => void
  _setDeleteShouldThrow: (shouldThrow: boolean, error?: Error) => void
  _getDeletedPaths: () => string[]
} {
  let uploadResult: UploadResult = { ...DEFAULT_UPLOAD_RESULT }
  let readFileResult: Buffer = Buffer.from('test file content')
  let deleteShouldThrow = false
  let deleteError: Error | undefined
  const deletedPaths: string[] = []

  const mockStorage: FileStorageService = {
    upload: mock(async (_file: Blob, subdirectory: string) => ({
      ...uploadResult,
      filePath: `/uploads/${subdirectory}/${uploadResult.filename}`,
    })),
    readFile: mock(async (_filePath: string) => readFileResult),
    delete: mock(async (filePath: string) => {
      if (deleteShouldThrow) {
        throw deleteError ?? new Error('Delete failed')
      }
      deletedPaths.push(filePath)
    }),
    exists: mock(async (_filePath: string) => true),
  }

  return {
    ...mockStorage,
    _reset: () => {
      uploadResult = { ...DEFAULT_UPLOAD_RESULT }
      readFileResult = Buffer.from('test file content')
      deleteShouldThrow = false
      deleteError = undefined
      deletedPaths.length = 0

      Object.values(mockStorage).forEach((method) => {
        if (typeof method === 'function' && 'mockClear' in method) {
          ;(method as ReturnType<typeof mock>).mockClear()
        }
      })
    },
    _setUploadResult: (result: UploadResult) => {
      uploadResult = result
    },
    _setReadFileResult: (buffer: Buffer) => {
      readFileResult = buffer
    },
    _setDeleteShouldThrow: (shouldThrow: boolean, error?: Error) => {
      deleteShouldThrow = shouldThrow
      deleteError = error
    },
    _getDeletedPaths: () => [...deletedPaths],
  }
}
