/**
 * File size limits for attachments.
 *
 * Centralized constants for file upload validation.
 */

/** Maximum file size for attachments in bytes (10MB) */
export const MAX_ATTACHMENT_FILE_SIZE_BYTES = 10 * 1024 * 1024

/** Maximum file size formatted for display in error messages */
export const MAX_ATTACHMENT_FILE_SIZE_DISPLAY = '10MB'

/** Allowed MIME types for file uploads */
export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xlsx
  'application/vnd.ms-excel', // xls
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // docx
  'application/msword', // doc
  'text/plain',
  'text/csv',
] as const
