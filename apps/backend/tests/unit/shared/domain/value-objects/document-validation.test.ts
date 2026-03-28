import { describe, expect, it } from 'bun:test'
import {
  formatCnpj,
  formatCpf,
  formatDocument,
  getDocumentType,
  isValidCnpj,
  isValidCpf,
  isValidDocument,
  normalizeDocument,
} from '@/shared/domain/value-objects/document-validation'

describe('Document Validation', () => {
  describe('normalizeDocument', () => {
    it('removes dots, dashes, and slashes', () => {
      expect(normalizeDocument('123.456.789-09')).toBe('12345678909')
      expect(normalizeDocument('12.345.678/0001-95')).toBe('12345678000195')
    })

    it('returns digits unchanged', () => {
      expect(normalizeDocument('12345678909')).toBe('12345678909')
    })

    it('handles empty string', () => {
      expect(normalizeDocument('')).toBe('')
    })
  })

  describe('getDocumentType', () => {
    it('returns CPF for 11 digits', () => {
      expect(getDocumentType('12345678909')).toBe('CPF')
      expect(getDocumentType('123.456.789-09')).toBe('CPF')
    })

    it('returns CNPJ for 14 digits', () => {
      expect(getDocumentType('12345678000195')).toBe('CNPJ')
      expect(getDocumentType('12.345.678/0001-95')).toBe('CNPJ')
    })

    it('returns UNKNOWN for other lengths', () => {
      expect(getDocumentType('12345')).toBe('UNKNOWN')
      expect(getDocumentType('')).toBe('UNKNOWN')
      expect(getDocumentType('1234567890')).toBe('UNKNOWN') // 10 digits
    })
  })

  describe('formatCpf', () => {
    it('formats a normalized CPF', () => {
      expect(formatCpf('12345678909')).toBe('123.456.789-09')
    })

    it('formats an already formatted CPF', () => {
      expect(formatCpf('123.456.789-09')).toBe('123.456.789-09')
    })

    it('returns input unchanged for wrong length', () => {
      expect(formatCpf('12345')).toBe('12345')
    })
  })

  describe('formatCnpj', () => {
    it('formats a normalized CNPJ', () => {
      expect(formatCnpj('12345678000195')).toBe('12.345.678/0001-95')
    })

    it('formats an already formatted CNPJ', () => {
      expect(formatCnpj('12.345.678/0001-95')).toBe('12.345.678/0001-95')
    })

    it('returns input unchanged for wrong length', () => {
      expect(formatCnpj('12345')).toBe('12345')
    })
  })

  describe('formatDocument', () => {
    it('formats CPF correctly', () => {
      expect(formatDocument('12345678909')).toBe('123.456.789-09')
    })

    it('formats CNPJ correctly', () => {
      expect(formatDocument('12345678000195')).toBe('12.345.678/0001-95')
    })

    it('returns unknown length unchanged', () => {
      expect(formatDocument('12345')).toBe('12345')
    })
  })

  describe('isValidCpf', () => {
    // Known valid CPFs (using the check digit algorithm)
    it('validates known valid CPFs', () => {
      expect(isValidCpf('529.982.247-25')).toBe(true)
      expect(isValidCpf('52998224725')).toBe(true)
    })

    it('rejects all-same-digit CPFs', () => {
      expect(isValidCpf('111.111.111-11')).toBe(false)
      expect(isValidCpf('000.000.000-00')).toBe(false)
      expect(isValidCpf('999.999.999-99')).toBe(false)
    })

    it('rejects CPF with wrong check digits', () => {
      expect(isValidCpf('529.982.247-26')).toBe(false) // last digit wrong
      expect(isValidCpf('529.982.247-15')).toBe(false) // both digits wrong
    })

    it('rejects CPF with wrong length', () => {
      expect(isValidCpf('12345')).toBe(false)
      expect(isValidCpf('123456789012')).toBe(false) // 12 digits
      expect(isValidCpf('')).toBe(false)
    })
  })

  describe('isValidCnpj', () => {
    // Known valid CNPJ
    it('validates known valid CNPJs', () => {
      expect(isValidCnpj('11.222.333/0001-81')).toBe(true)
      expect(isValidCnpj('11222333000181')).toBe(true)
    })

    it('rejects all-same-digit CNPJs', () => {
      expect(isValidCnpj('11.111.111/1111-11')).toBe(false)
      expect(isValidCnpj('00.000.000/0000-00')).toBe(false)
    })

    it('rejects CNPJ with wrong check digits', () => {
      expect(isValidCnpj('11.222.333/0001-82')).toBe(false) // last digit wrong
    })

    it('rejects CNPJ with wrong length', () => {
      expect(isValidCnpj('12345')).toBe(false)
      expect(isValidCnpj('')).toBe(false)
    })
  })

  describe('isValidDocument', () => {
    it('validates CPF when 11 digits', () => {
      expect(isValidDocument('529.982.247-25')).toBe(true)
    })

    it('validates CNPJ when 14 digits', () => {
      expect(isValidDocument('11.222.333/0001-81')).toBe(true)
    })

    it('returns false for unknown length', () => {
      expect(isValidDocument('12345')).toBe(false)
      expect(isValidDocument('')).toBe(false)
    })

    it('returns false for invalid CPF', () => {
      expect(isValidDocument('111.111.111-11')).toBe(false)
    })

    it('returns false for invalid CNPJ', () => {
      expect(isValidDocument('11.111.111/1111-11')).toBe(false)
    })
  })
})
