import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import type { FileStoragePort, UploadResult } from '@/shared/domain/ports/file-storage.port'
import { FileValidationError } from '@/shared/infra/services/file-storage.service'

const DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export interface S3Config {
  endpoint: string
  bucket: string
  region: string
  accessKeyId: string
  secretAccessKey: string
  forcePathStyle: boolean
  /** Maximum file size in bytes (default: 10MB) */
  maxFileSize?: number
  /** Allowed MIME types (if empty, all types allowed) */
  allowedMimeTypes?: string[]
}

export class S3FileStorageService implements FileStoragePort {
  private client: S3Client
  private bucket: string
  private readonly maxFileSize: number
  private readonly allowedMimeTypes: string[]

  constructor(config: S3Config) {
    this.bucket = config.bucket
    this.maxFileSize = config.maxFileSize ?? DEFAULT_MAX_FILE_SIZE
    this.allowedMimeTypes = config.allowedMimeTypes ?? []
    this.client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      forcePathStyle: config.forcePathStyle,
    })
  }

  /**
   * Verify that the S3 bucket is accessible.
   * Should be called at application startup to fail fast on misconfiguration.
   */
  async initialize(): Promise<void> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }))
      console.log(`S3 bucket '${this.bucket}' is accessible`)
    } catch (error: unknown) {
      const err = error as { name?: string; message?: string }
      throw new Error(`S3 bucket '${this.bucket}' is not accessible: ${err.name ?? err.message}`)
    }
  }

  /**
   * Check if a file exists in S3.
   */
  async exists(filePath: string): Promise<boolean> {
    try {
      await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: filePath }))
      return true
    } catch {
      return false
    }
  }

  async upload(file: Blob, subdirectory?: string): Promise<UploadResult> {
    const originalFilename = (file as File).name || 'unnamed'
    const contentType = file.type || 'application/octet-stream'
    const fileSize = file.size

    // Validate file size
    if (fileSize > this.maxFileSize) {
      throw new FileValidationError(
        `File size (${fileSize} bytes) exceeds maximum allowed size (${this.maxFileSize} bytes)`
      )
    }

    // Validate MIME type if restrictions are set (strip parameters like ;charset=utf-8)
    const baseMimeType = contentType.split(';')[0]!.trim()
    if (this.allowedMimeTypes.length > 0 && !this.allowedMimeTypes.includes(baseMimeType)) {
      throw new FileValidationError(
        `File type '${baseMimeType}' is not allowed. Allowed types: ${this.allowedMimeTypes.join(', ')}`
      )
    }

    const ext = originalFilename.split('.').pop() || ''
    const filename = `${crypto.randomUUID()}.${ext}`
    const key = subdirectory ? `${subdirectory}/${filename}` : filename

    const buffer = Buffer.from(await file.arrayBuffer())

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      })
    )

    return {
      filename,
      originalFilename,
      filePath: key,
      fileSize: buffer.length,
      contentType,
    }
  }

  async readFile(filePath: string): Promise<Buffer> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: filePath,
        })
      )

      const stream = response.Body
      if (!stream) throw new Error(`File not found: ${filePath}`)

      const chunks: Uint8Array[] = []
      for await (const chunk of stream as AsyncIterable<Uint8Array>) {
        chunks.push(chunk)
      }
      return Buffer.concat(chunks)
    } catch (error: unknown) {
      const err = error as { name?: string; message?: string }
      if (err.name === 'NoSuchKey' || err.name === 'NotFound') {
        throw new Error(`File not found: ${filePath}`)
      }
      if (err.name === 'AccessDenied' || err.name === 'NoSuchBucket') {
        throw new Error(`S3 access error: ${err.message}`)
      }
      throw new Error(`S3 read failed for '${filePath}': ${err.message}`)
    }
  }

  async delete(filePath: string): Promise<boolean> {
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: filePath,
        })
      )
      return true
    } catch (error: unknown) {
      const err = error as { name?: string; message?: string }
      if (err.name === 'NoSuchKey' || err.name === 'NotFound') {
        return false
      }
      if (err.name === 'AccessDenied' || err.name === 'NoSuchBucket') {
        throw new Error(`S3 access error: ${err.message}`)
      }
      throw new Error(`S3 delete failed for '${filePath}': ${err.message}`)
    }
  }
}
