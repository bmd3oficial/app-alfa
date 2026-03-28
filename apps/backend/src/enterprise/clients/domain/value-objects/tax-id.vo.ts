import {
  formatCnpj,
  isValidCnpj,
  normalizeCnpj,
  normalizeDocument,
} from '@/shared/domain/value-objects/document-validation'

export const normalizeTaxId = normalizeCnpj
export const formatTaxId = formatCnpj
export const isValidTaxId = isValidCnpj
export { normalizeDocument }
