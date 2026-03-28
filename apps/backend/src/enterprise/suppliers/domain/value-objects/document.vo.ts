/**
 * Document Value Object
 *
 * Re-exports document validation utilities from the shared kernel.
 * This file exists for backwards compatibility with existing imports.
 *
 * @see @/shared/domain/value-objects/document-validation
 */

export {
  formatCnpj,
  formatCpf,
  formatDocument,
  getDocumentType,
  isValidCnpj,
  isValidCpf,
  isValidDocument,
  normalizeDocument,
} from '@/shared/domain/value-objects/document-validation'
