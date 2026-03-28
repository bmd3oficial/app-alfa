import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_ATTACHMENT_FILE_SIZE_BYTES,
} from '@/shared/domain/constants'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import { FileStorageService } from './file-storage.service'
import { S3FileStorageService } from './s3-file-storage.service'

export function createFileStorage(): FileStoragePort {
  const storageType = process.env.FILE_STORAGE_TYPE ?? 'local'

  if (storageType === 'minio' || storageType === 's3') {
    return new S3FileStorageService({
      endpoint: process.env.MINIO_ENDPOINT ?? 'http://localhost:9000',
      bucket: process.env.MINIO_BUCKET ?? 'alfa-uploads',
      region: process.env.MINIO_REGION ?? 'us-east-1',
      accessKeyId: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
      secretAccessKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin',
      forcePathStyle: true,
      maxFileSize: MAX_ATTACHMENT_FILE_SIZE_BYTES,
      allowedMimeTypes: [...ALLOWED_UPLOAD_MIME_TYPES],
    })
  }

  return new FileStorageService({
    uploadsDir: process.env.UPLOADS_DIR ?? './uploads',
    maxFileSize: MAX_ATTACHMENT_FILE_SIZE_BYTES,
    allowedMimeTypes: [...ALLOWED_UPLOAD_MIME_TYPES],
  })
}
