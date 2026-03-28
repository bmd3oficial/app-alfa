/**
 * Brazilian Document Validation Utilities
 *
 * Validates and normalizes Brazilian CPF and CNPJ documents.
 * CPF format: XXX.XXX.XXX-XX (11 digits)
 * CNPJ format: XX.XXX.XXX/XXXX-XX (14 digits)
 *
 * This module is part of the shared kernel and can be used by any bounded context
 * that needs to validate Brazilian tax documents.
 */

/**
 * Removes all non-digit characters from a document string.
 */
export function normalizeDocument(document: string): string {
  return document.replace(/\D/g, '')
}

/**
 * Detects whether a document is CPF or CNPJ based on length.
 */
export function getDocumentType(document: string): 'CPF' | 'CNPJ' | 'UNKNOWN' {
  const normalized = normalizeDocument(document)
  if (normalized.length === 11) return 'CPF'
  if (normalized.length === 14) return 'CNPJ'
  return 'UNKNOWN'
}

/**
 * Formats a normalized CPF to the standard format XXX.XXX.XXX-XX.
 */
export function formatCpf(cpf: string): string {
  const normalized = normalizeDocument(cpf)
  if (normalized.length !== 11) return cpf

  return normalized.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
}

/**
 * Formats a normalized CNPJ to the standard format XX.XXX.XXX/XXXX-XX.
 */
export function formatCnpj(cnpj: string): string {
  const normalized = normalizeDocument(cnpj)
  if (normalized.length !== 14) return cnpj

  return normalized.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')
}

/**
 * Formats a document (CPF or CNPJ) to the standard format.
 */
export function formatDocument(document: string): string {
  const type = getDocumentType(document)
  if (type === 'CPF') return formatCpf(document)
  if (type === 'CNPJ') return formatCnpj(document)
  return document
}

/**
 * Validates a CPF using the official algorithm.
 *
 * @param cpf - CPF string (can be formatted or just digits)
 * @returns true if valid, false otherwise
 */
export function isValidCpf(cpf: string): boolean {
  const normalized = normalizeDocument(cpf)

  if (normalized.length !== 11) return false

  // Check for known invalid patterns (all same digits)
  if (/^(\d)\1{10}$/.test(normalized)) return false

  // Calculate first check digit
  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += parseInt(normalized.charAt(i), 10) * (10 - i)
  }
  let remainder = sum % 11
  const firstCheckDigit = remainder < 2 ? 0 : 11 - remainder

  if (parseInt(normalized.charAt(9), 10) !== firstCheckDigit) return false

  // Calculate second check digit
  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += parseInt(normalized.charAt(i), 10) * (11 - i)
  }
  remainder = sum % 11
  const secondCheckDigit = remainder < 2 ? 0 : 11 - remainder

  return parseInt(normalized.charAt(10), 10) === secondCheckDigit
}

/**
 * Validates a CNPJ using the official algorithm.
 *
 * @param cnpj - CNPJ string (can be formatted or just digits)
 * @returns true if valid, false otherwise
 */
export function isValidCnpj(cnpj: string): boolean {
  const normalized = normalizeDocument(cnpj)

  if (normalized.length !== 14) return false

  // Check for known invalid patterns (all same digits)
  if (/^(\d)\1{13}$/.test(normalized)) return false

  // Calculate first check digit
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  let sum = 0
  for (let i = 0; i < 12; i++) {
    sum += parseInt(normalized.charAt(i), 10) * weights1[i]!
  }
  let remainder = sum % 11
  const firstCheckDigit = remainder < 2 ? 0 : 11 - remainder

  if (parseInt(normalized.charAt(12), 10) !== firstCheckDigit) return false

  // Calculate second check digit
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  sum = 0
  for (let i = 0; i < 13; i++) {
    sum += parseInt(normalized.charAt(i), 10) * weights2[i]!
  }
  remainder = sum % 11
  const secondCheckDigit = remainder < 2 ? 0 : 11 - remainder

  return parseInt(normalized.charAt(13), 10) === secondCheckDigit
}

/**
 * Validates a document (CPF or CNPJ) using the appropriate algorithm.
 *
 * @param document - Document string (can be formatted or just digits)
 * @returns true if valid, false otherwise
 */
export function isValidDocument(document: string): boolean {
  const type = getDocumentType(document)
  if (type === 'CPF') return isValidCpf(document)
  if (type === 'CNPJ') return isValidCnpj(document)
  return false
}

// Re-export normalizeCnpj for backwards compatibility with cnpj.vo.ts
export const normalizeCnpj = normalizeDocument
