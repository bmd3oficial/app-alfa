import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { FileValidationError } from '@/shared/infra/services/file-storage.service'

// Mock @aws-sdk/client-s3 before importing S3FileStorageService
const mockSend = mock(() => Promise.resolve({}))

mock.module('@aws-sdk/client-s3', () => ({
  S3Client: class MockS3Client {
    send = mockSend
  },
  PutObjectCommand: class MockPutObjectCommand {
    constructor(public input: unknown) {}
  },
  GetObjectCommand: class MockGetObjectCommand {
    constructor(public input: unknown) {}
  },
  DeleteObjectCommand: class MockDeleteObjectCommand {
    constructor(public input: unknown) {}
  },
  HeadBucketCommand: class MockHeadBucketCommand {
    constructor(public input: unknown) {}
  },
  HeadObjectCommand: class MockHeadObjectCommand {
    constructor(public input: unknown) {}
  },
}))

// Import AFTER mocking
import {
  type S3Config,
  S3FileStorageService,
} from '@/shared/infra/services/s3-file-storage.service'

const DEFAULT_CONFIG: S3Config = {
  endpoint: 'http://localhost:9000',
  bucket: 'test-bucket',
  region: 'us-east-1',
  accessKeyId: 'test-key',
  secretAccessKey: 'test-secret',
  forcePathStyle: true,
}

function createTestFile(content: string, name: string, type: string): File {
  return new File([content], name, { type })
}

describe('S3FileStorageService', () => {
  beforeEach(() => {
    mockSend.mockClear()
    mockSend.mockImplementation(() => Promise.resolve({}))
  })

  describe('initialize', () => {
    it('should succeed when bucket is accessible', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() => Promise.resolve({}))

      await expect(service.initialize()).resolves.toBeUndefined()
      expect(mockSend).toHaveBeenCalledTimes(1)
    })

    it('should throw when bucket is not accessible', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'NotFound', message: 'Bucket not found' })
      )

      await expect(service.initialize()).rejects.toThrow(
        "S3 bucket 'test-bucket' is not accessible: NotFound"
      )
    })

    it('should use message when name is not available', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() => Promise.reject({ message: 'Connection refused' }))

      await expect(service.initialize()).rejects.toThrow(
        "S3 bucket 'test-bucket' is not accessible: Connection refused"
      )
    })
  })

  describe('exists', () => {
    it('should return true when file exists', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() => Promise.resolve({}))

      const result = await service.exists('documents/report.pdf')

      expect(result).toBe(true)
      expect(mockSend).toHaveBeenCalledTimes(1)
    })

    it('should return false when file does not exist', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() => Promise.reject({ name: 'NotFound', message: 'Not found' }))

      const result = await service.exists('nonexistent/file.txt')

      expect(result).toBe(false)
    })

    it('should return false on any error', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'AccessDenied', message: 'Forbidden' })
      )

      const result = await service.exists('restricted/file.txt')

      expect(result).toBe(false)
    })
  })

  describe('delete error handling', () => {
    it('should return true on successful delete', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() => Promise.resolve({}))

      const result = await service.delete('documents/report.pdf')

      expect(result).toBe(true)
      expect(mockSend).toHaveBeenCalledTimes(1)
    })

    it('should return false when file does not exist (NoSuchKey)', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'NoSuchKey', message: 'The specified key does not exist.' })
      )

      const result = await service.delete('nonexistent.pdf')

      expect(result).toBe(false)
    })

    it('should return false when file does not exist (NotFound)', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() => Promise.reject({ name: 'NotFound', message: 'Not found' }))

      const result = await service.delete('nonexistent.pdf')

      expect(result).toBe(false)
    })

    it('should throw on AccessDenied error', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'AccessDenied', message: 'Access Denied' })
      )

      await expect(service.delete('protected/file.pdf')).rejects.toThrow(
        'S3 access error: Access Denied'
      )
    })

    it('should throw on NoSuchBucket error', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'NoSuchBucket', message: 'The specified bucket does not exist' })
      )

      await expect(service.delete('file.pdf')).rejects.toThrow(
        'S3 access error: The specified bucket does not exist'
      )
    })

    it('should throw generic error for unexpected failures', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'InternalError', message: 'Something went wrong' })
      )

      await expect(service.delete('file.pdf')).rejects.toThrow(
        "S3 delete failed for 'file.pdf': Something went wrong"
      )
    })
  })

  describe('readFile error handling', () => {
    it('should throw file not found for NoSuchKey', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'NoSuchKey', message: 'The specified key does not exist.' })
      )

      await expect(service.readFile('nonexistent.pdf')).rejects.toThrow(
        'File not found: nonexistent.pdf'
      )
    })

    it('should throw file not found for NotFound', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() => Promise.reject({ name: 'NotFound', message: 'Not found' }))

      await expect(service.readFile('nonexistent.pdf')).rejects.toThrow(
        'File not found: nonexistent.pdf'
      )
    })

    it('should throw access error for AccessDenied', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'AccessDenied', message: 'Access Denied' })
      )

      await expect(service.readFile('protected/file.pdf')).rejects.toThrow(
        'S3 access error: Access Denied'
      )
    })

    it('should throw access error for NoSuchBucket', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'NoSuchBucket', message: 'The specified bucket does not exist' })
      )

      await expect(service.readFile('file.pdf')).rejects.toThrow(
        'S3 access error: The specified bucket does not exist'
      )
    })

    it('should throw generic error for unexpected failures', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() =>
        Promise.reject({ name: 'InternalError', message: 'Something went wrong' })
      )

      await expect(service.readFile('file.pdf')).rejects.toThrow(
        "S3 read failed for 'file.pdf': Something went wrong"
      )
    })

    it('should throw when response body is empty', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      mockSend.mockImplementation(() => Promise.resolve({ Body: null }))

      await expect(service.readFile('empty-body.pdf')).rejects.toThrow(
        'File not found: empty-body.pdf'
      )
    })
  })

  describe('file size validation', () => {
    it('should reject files exceeding max size', async () => {
      const service = new S3FileStorageService({
        ...DEFAULT_CONFIG,
        maxFileSize: 100, // 100 bytes
      })

      // Create a file larger than 100 bytes
      const largeContent = 'x'.repeat(200)
      const file = createTestFile(largeContent, 'large.txt', 'text/plain')

      await expect(service.upload(file)).rejects.toThrow(FileValidationError)
      await expect(service.upload(file)).rejects.toThrow('exceeds maximum')

      // S3 send should never be called
      expect(mockSend).not.toHaveBeenCalled()
    })

    it('should reject files exceeding default max size (10MB)', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      // Create a blob larger than 10MB
      const size = 10 * 1024 * 1024 + 1 // 10MB + 1 byte
      const file = new File([new ArrayBuffer(size)], 'huge.bin', {
        type: 'application/octet-stream',
      })

      await expect(service.upload(file)).rejects.toThrow(FileValidationError)
      await expect(service.upload(file)).rejects.toThrow('exceeds maximum')
    })

    it('should accept files within max size', async () => {
      const service = new S3FileStorageService({
        ...DEFAULT_CONFIG,
        maxFileSize: 1000,
      })

      const file = createTestFile('small content', 'small.txt', 'text/plain')

      const result = await service.upload(file)

      expect(result).toBeDefined()
      expect(result.originalFilename).toBe('small.txt')
      expect(result.contentType).toContain('text/plain')
      expect(mockSend).toHaveBeenCalledTimes(1)
    })

    it('should accept files exactly at max size', async () => {
      const content = 'x'.repeat(100)
      const service = new S3FileStorageService({
        ...DEFAULT_CONFIG,
        maxFileSize: 100,
      })

      const file = createTestFile(content, 'exact.txt', 'text/plain')

      const result = await service.upload(file)

      expect(result).toBeDefined()
      expect(mockSend).toHaveBeenCalledTimes(1)
    })
  })

  describe('MIME type validation', () => {
    it('should reject files with disallowed MIME types', async () => {
      const service = new S3FileStorageService({
        ...DEFAULT_CONFIG,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
      })

      const file = createTestFile('not an image', 'archive.zip', 'application/zip')

      await expect(service.upload(file)).rejects.toThrow(FileValidationError)
      await expect(service.upload(file)).rejects.toThrow('not allowed')

      // S3 send should never be called
      expect(mockSend).not.toHaveBeenCalled()
    })

    it('should accept files with allowed MIME types', async () => {
      const service = new S3FileStorageService({
        ...DEFAULT_CONFIG,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
      })

      const file = createTestFile('pdf content', 'document.pdf', 'application/pdf')

      const result = await service.upload(file)

      expect(result).toBeDefined()
      expect(result.contentType).toBe('application/pdf')
      expect(mockSend).toHaveBeenCalledTimes(1)
    })

    it('should accept any MIME type when allowedMimeTypes is empty', async () => {
      const service = new S3FileStorageService({
        ...DEFAULT_CONFIG,
        allowedMimeTypes: [],
      })

      const file = createTestFile('data', 'file.xyz', 'application/x-custom')

      const result = await service.upload(file)

      expect(result).toBeDefined()
      expect(mockSend).toHaveBeenCalledTimes(1)
    })

    it('should accept any MIME type when allowedMimeTypes is not configured', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      const file = createTestFile('data', 'file.xyz', 'application/x-custom')

      const result = await service.upload(file)

      expect(result).toBeDefined()
      expect(mockSend).toHaveBeenCalledTimes(1)
    })

    it('should include allowed types in error message', async () => {
      const allowedTypes = ['image/jpeg', 'image/png']
      const service = new S3FileStorageService({
        ...DEFAULT_CONFIG,
        allowedMimeTypes: allowedTypes,
      })

      const file = createTestFile('data', 'file.zip', 'application/zip')

      try {
        await service.upload(file)
        expect(true).toBe(false) // Should not reach here
      } catch (error) {
        expect(error).toBeInstanceOf(FileValidationError)
        const message = (error as FileValidationError).message
        expect(message).toContain('image/jpeg')
        expect(message).toContain('image/png')
        expect(message).toContain('application/zip')
      }
    })
  })

  describe('combined validation', () => {
    it('should check file size before MIME type', async () => {
      const service = new S3FileStorageService({
        ...DEFAULT_CONFIG,
        maxFileSize: 10,
        allowedMimeTypes: ['image/jpeg'],
      })

      // File is too large AND wrong MIME type
      const file = createTestFile('x'.repeat(100), 'big.zip', 'application/zip')

      // Should fail on size first
      await expect(service.upload(file)).rejects.toThrow('exceeds maximum')
    })

    it('should validate MIME type when size is ok but type is wrong', async () => {
      const service = new S3FileStorageService({
        ...DEFAULT_CONFIG,
        maxFileSize: 10000,
        allowedMimeTypes: ['image/jpeg'],
      })

      const file = createTestFile('small', 'file.zip', 'application/zip')

      await expect(service.upload(file)).rejects.toThrow('not allowed')
    })
  })

  describe('upload success', () => {
    it('should return correct upload result with subdirectory', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      const file = createTestFile('hello world', 'report.pdf', 'application/pdf')

      const result = await service.upload(file, 'documents')

      expect(result.originalFilename).toBe('report.pdf')
      expect(result.contentType).toBe('application/pdf')
      expect(result.filePath).toContain('documents/')
      expect(result.filename).toMatch(/^[0-9a-f-]+\.pdf$/)
      expect(result.fileSize).toBeGreaterThan(0)
      expect(mockSend).toHaveBeenCalledTimes(1)
    })

    it('should return correct upload result without subdirectory', async () => {
      const service = new S3FileStorageService(DEFAULT_CONFIG)

      const file = createTestFile('data', 'photo.jpg', 'image/jpeg')

      const result = await service.upload(file)

      expect(result.originalFilename).toBe('photo.jpg')
      expect(result.contentType).toBe('image/jpeg')
      expect(result.filePath).not.toContain('/')
      expect(result.filename).toMatch(/^[0-9a-f-]+\.jpg$/)
      expect(mockSend).toHaveBeenCalledTimes(1)
    })
  })
})
