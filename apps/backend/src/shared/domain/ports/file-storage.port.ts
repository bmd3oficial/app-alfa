export interface UploadResult {
  filename: string
  originalFilename: string
  filePath: string
  fileSize: number
  contentType: string
}

export interface FileStoragePort {
  upload(file: Blob, subdirectory?: string): Promise<UploadResult>
  readFile(filePath: string): Promise<Buffer>
  delete(filePath: string): Promise<boolean>
  /** Verify storage backend is accessible (e.g., S3 bucket exists). Optional for local storage. */
  initialize?(): Promise<void>
  /** Check if a file exists at the given path. Optional for adapters that don't support it. */
  exists?(filePath: string): Promise<boolean>
}
