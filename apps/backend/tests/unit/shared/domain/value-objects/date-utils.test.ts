import { describe, expect, it } from 'bun:test'
import { parseDate, parseDateOptional } from '@/shared/domain/value-objects/date-utils'

describe('Date Utils', () => {
  describe('parseDate', () => {
    it('returns same Date object when given a Date', () => {
      const date = new Date('2026-01-15T10:30:00Z')
      const result = parseDate(date)

      expect(result).toBe(date) // Same reference
      expect(result.toISOString()).toBe('2026-01-15T10:30:00.000Z')
    })

    it('parses ISO date string to Date', () => {
      const result = parseDate('2026-01-15')

      expect(result).toBeInstanceOf(Date)
      expect(result.getFullYear()).toBe(2026)
      expect(result.getMonth()).toBe(0) // January = 0
      expect(result.getDate()).toBe(15)
    })

    it('parses ISO datetime string to Date', () => {
      const result = parseDate('2026-01-15T10:30:00Z')

      expect(result).toBeInstanceOf(Date)
      expect(result.toISOString()).toBe('2026-01-15T10:30:00.000Z')
    })

    it('parses date string without timezone', () => {
      const result = parseDate('2026-06-15T14:00:00')

      expect(result).toBeInstanceOf(Date)
      expect(result.getFullYear()).toBe(2026)
    })
  })

  describe('parseDateOptional', () => {
    it('returns undefined when given undefined', () => {
      const result = parseDateOptional(undefined)

      expect(result).toBeUndefined()
    })

    it('returns null when given null', () => {
      const result = parseDateOptional(null)

      expect(result).toBeNull()
    })

    it('returns Date when given a Date', () => {
      const date = new Date('2026-01-15T10:30:00Z')
      const result = parseDateOptional(date)

      expect(result).toBe(date)
    })

    it('parses string to Date', () => {
      const result = parseDateOptional('2026-01-15')

      expect(result).toBeInstanceOf(Date)
      expect(result!.getFullYear()).toBe(2026)
    })
  })
})
