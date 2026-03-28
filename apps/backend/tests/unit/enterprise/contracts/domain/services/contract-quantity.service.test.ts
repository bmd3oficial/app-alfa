import { describe, expect, it } from 'bun:test'
import { calculateProgressPercentage } from '@/enterprise/contracts/domain/services/contract-quantity.service'

describe('ContractQuantityService', () => {
  describe('calculateProgressPercentage', () => {
    it('should return 0 when consumed is 0', () => {
      const result = calculateProgressPercentage('0', '1000')
      expect(result).toBe(0)
    })

    it('should return 100 when consumed equals total', () => {
      const result = calculateProgressPercentage('1000', '1000')
      expect(result).toBe(100)
    })

    it('should return 50 when consumed is half of total', () => {
      const result = calculateProgressPercentage('500', '1000')
      expect(result).toBe(50)
    })

    it('should round to nearest integer', () => {
      // 333.33... should round to 33
      const result = calculateProgressPercentage('333.33', '1000')
      expect(result).toBe(33)
    })

    it('should round up when above .5', () => {
      // 666.67... should round to 67
      const result = calculateProgressPercentage('666.67', '1000')
      expect(result).toBe(67)
    })

    it('should cap at 100 when consumed exceeds total', () => {
      const result = calculateProgressPercentage('1500', '1000')
      expect(result).toBe(100)
    })

    it('should return 0 when total is 0', () => {
      const result = calculateProgressPercentage('500', '0')
      expect(result).toBe(0)
    })

    it('should return 0 when total is negative', () => {
      const result = calculateProgressPercentage('500', '-100')
      expect(result).toBe(0)
    })

    it('should handle null consumed as 0', () => {
      const result = calculateProgressPercentage(null, '1000')
      expect(result).toBe(0)
    })

    it('should handle null total as 0', () => {
      const result = calculateProgressPercentage('500', null)
      expect(result).toBe(0)
    })

    it('should handle both null values', () => {
      const result = calculateProgressPercentage(null, null)
      expect(result).toBe(0)
    })

    it('should handle decimal values correctly', () => {
      const result = calculateProgressPercentage('250.50', '1000.00')
      expect(result).toBe(25) // 25.05% rounds to 25
    })

    it('should handle small quantities', () => {
      const result = calculateProgressPercentage('0.5', '10')
      expect(result).toBe(5)
    })

    it('should handle large quantities', () => {
      const result = calculateProgressPercentage('50000', '100000')
      expect(result).toBe(50)
    })

    it('should handle very small percentages', () => {
      const result = calculateProgressPercentage('1', '10000')
      expect(result).toBe(0) // 0.01% rounds to 0
    })

    it('should handle precision edge cases', () => {
      // 99.5% should round to 100
      const result = calculateProgressPercentage('995', '1000')
      expect(result).toBe(100) // Actually 99.5, rounds to 100
    })

    it('should return integer values only', () => {
      const result = calculateProgressPercentage('333', '1000')
      expect(Number.isInteger(result)).toBe(true)
    })
  })
})
