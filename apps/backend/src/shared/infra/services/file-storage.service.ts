import { randomUUID } from 'node:crypto'
import { createReadStream, existsSync, type ReadStream } from 'node:fs'
import { mkdir, stat, unlink } from 'node:fs/promises'
import { extname, join } from 'node:path'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'

/**
 * Configuration for file storage service
 */
export interface FileStorageConfig {
  /** Base directory for uploads (relative to project root or absolute) */
  uploadsDir: string
  /** Maximum file size in bytes (default: 10MB) */
  maxFileSize?: number
  /** Allowed MIME types (if empty, all types allowed) */
  allowedMimeTypes?: string[]
}

/**
 * Result of a file upload operation
 */
export interface UploadResult {
  /** Generated filename (UUID-based) */
  filename: string
  /** Original filename from upload */
  originalFilename: string
  /** Full file path on disk */
  filePath: string
  /** File size in bytes */
  fileSize: number
  /** MIME type of the file */
  contentType: string
}

/**
 * File metadata for download
 */
export interface FileMetadata {
  filename: string
  filePath: string
  fileSize: number
  contentType: string
}

/**
 * Error thrown when file validation fails
 */
export class FileValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FileValidationError'
  }
}

/**
 * Error thrown when file is not found
 */
export class FileNotFoundError extends Error {
  constructor(filename: string) {
    super(`File not found: ${filename}`)
    this.name = 'FileNotFoundError'
  }
}

const DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

/**
 * File storage service for handling file uploads, downloads, and deletions.
 * Currently uses local filesystem storage, but can be extended to support S3/GCS.
 */
export class FileStorageService implements FileStoragePort {
  private readonly uploadsDir: string
  private readonly maxFileSize: number
  private readonly allowedMimeTypes: string[]

  constructor(config: FileStorageConfig) {
    this.uploadsDir = config.uploadsDir
    this.maxFileSize = config.maxFileSize ?? DEFAULT_MAX_FILE_SIZE
    this.allowedMimeTypes = config.allowedMimeTypes ?? []
  }

  /**
   * Initialize the storage service by creating the uploads directory if it doesn't exist.
   */
  async initialize(): Promise<void> {
    await mkdir(this.uploadsDir, { recursive: true })
  }

  /**
   * Upload a file from a Blob/File object.
   *
   * @param file - The file to upload (Blob or File from multipart form)
   * @param subdirectory - Optional subdirectory within uploads (e.g., 'suppliers', 'clients')
   * @returns Upload result with file metadata
   */
  async upload(file: Blob, subdirectory?: string): Promise<UploadResult> {
    // Get original filename
    const originalFilename = (file as File).name ?? 'unnamed'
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

    // Generate unique filename
    const extension = extname(originalFilename)
    const filename = `${randomUUID()}${extension}`

    // Determine target directory
    const targetDir = subdirectory ? join(this.uploadsDir, subdirectory) : this.uploadsDir
    await mkdir(targetDir, { recursive: true })

    // Write file to disk
    const filePath = join(targetDir, filename)
    const arrayBuffer = await file.arrayBuffer()
    await Bun.write(filePath, arrayBuffer)

    return {
      filename,
      originalFilename,
      filePath,
      fileSize,
      contentType,
    }
  }

  /**
   * Get a readable stream for a file.
   *
   * @param filePath - Full path to the file
   * @returns ReadStream for the file
   */
  getFileStream(filePath: string): ReadStream {
    if (!existsSync(filePath)) {
      throw new FileNotFoundError(filePath)
    }
    return createReadStream(filePath)
  }

  /**
   * Read a file and return its contents as a Buffer.
   *
   * @param filePath - Full path to the file
   * @returns File contents as Buffer
   */
  async readFile(filePath: string): Promise<Buffer> {
    if (!existsSync(filePath)) {
      throw new FileNotFoundError(filePath)
    }
    const file = Bun.file(filePath)
    const arrayBuffer = await file.arrayBuffer()
    return Buffer.from(arrayBuffer)
  }

  /**
   * Get file metadata.
   *
   * @param filePath - Full path to the file
   * @returns File metadata
   */
  async getFileMetadata(filePath: string): Promise<{ size: number; exists: boolean }> {
    try {
      const stats = await stat(filePath)
      return { size: stats.size, exists: true }
    } catch {
      return { size: 0, exists: false }
    }
  }

  /**
   * Delete a file from storage.
   *
   * @param filePath - Full path to the file
   * @returns true if file was deleted, false if file didn't exist
   */
  async delete(filePath: string): Promise<boolean> {
    if (!existsSync(filePath)) {
      return false
    }
    await unlink(filePath)
    return true
  }

  /**
   * Check if a file exists.
   *
   * @param filePath - Full path to the file
   * @returns true if file exists
   */
  async exists(filePath: string): Promise<boolean> {
    return existsSync(filePath)
  }

  /**
   * Get the uploads directory path.
   */
  getUploadsDir(): string {
    return this.uploadsDir
  }
}

/**
 * Create a file storage service with default configuration.
 * Reads UPLOADS_DIR from environment variable, defaults to './uploads'.
 */
export function createFileStorageService(config?: Partial<FileStorageConfig>): FileStorageService {
  const uploadsDir = config?.uploadsDir ?? process.env.UPLOADS_DIR ?? './uploads'

  return new FileStorageService({
    uploadsDir,
    maxFileSize: config?.maxFileSize ?? DEFAULT_MAX_FILE_SIZE,
    allowedMimeTypes: config?.allowedMimeTypes ?? [],
  })
}
