import { describe, expect, it } from 'bun:test'
import {
  addMoney,
  createMoney,
  multiplyMoney,
  subtractMoney,
} from '@/shared/domain/value-objects/money'

describe('Money Value Object', () => {
  describe('createMoney', () => {
    it('creates money with amount and default currency BRL', () => {
      const money = createMoney(100)

      expect(money.amount).toBe(100)
      expect(money.currency).toBe('BRL')
    })

    it('creates money with explicit currency', () => {
      const money = createMoney(50, 'USD')

      expect(money.amount).toBe(50)
      expect(money.currency).toBe('USD')
    })

    it('creates money with EUR currency', () => {
      const money = createMoney(200, 'EUR')

      expect(money.amount).toBe(200)
      expect(money.currency).toBe('EUR')
    })

    it('creates money with zero amount', () => {
      const money = createMoney(0)

      expect(money.amount).toBe(0)
    })

    it('throws for negative amount', () => {
      expect(() => createMoney(-10)).toThrow()
    })
  })

  describe('addMoney', () => {
    it('adds two money values with same currency', () => {
      const a = createMoney(100, 'BRL')
      const b = createMoney(50, 'BRL')

      const result = addMoney(a, b)

      expect(result.amount).toBe(150)
      expect(result.currency).toBe('BRL')
    })

    it('adds zero to money', () => {
      const a = createMoney(100, 'BRL')
      const b = createMoney(0, 'BRL')

      const result = addMoney(a, b)

      expect(result.amount).toBe(100)
    })

    it('throws when currencies differ', () => {
      const a = createMoney(100, 'BRL')
      const b = createMoney(50, 'USD')

      expect(() => addMoney(a, b)).toThrow('Cannot add money with different currencies')
    })
  })

  describe('subtractMoney', () => {
    it('subtracts two money values with same currency', () => {
      const a = createMoney(100, 'BRL')
      const b = createMoney(30, 'BRL')

      const result = subtractMoney(a, b)

      expect(result.amount).toBe(70)
      expect(result.currency).toBe('BRL')
    })

    it('throws when result would be negative', () => {
      const a = createMoney(30, 'BRL')
      const b = createMoney(100, 'BRL')

      // createMoney validates nonnegative, so this should throw
      expect(() => subtractMoney(a, b)).toThrow()
    })

    it('throws when currencies differ', () => {
      const a = createMoney(100, 'BRL')
      const b = createMoney(50, 'EUR')

      expect(() => subtractMoney(a, b)).toThrow('Cannot subtract money with different currencies')
    })
  })

  describe('multiplyMoney', () => {
    it('multiplies money by a factor', () => {
      const money = createMoney(100, 'BRL')

      const result = multiplyMoney(money, 3)

      expect(result.amount).toBe(300)
      expect(result.currency).toBe('BRL')
    })

    it('multiplies money by zero', () => {
      const money = createMoney(100, 'BRL')

      const result = multiplyMoney(money, 0)

      expect(result.amount).toBe(0)
    })

    it('multiplies money by fractional factor', () => {
      const money = createMoney(100, 'BRL')

      const result = multiplyMoney(money, 0.5)

      expect(result.amount).toBe(50)
    })

    it('preserves currency after multiplication', () => {
      const money = createMoney(50, 'USD')

      const result = multiplyMoney(money, 2)

      expect(result.currency).toBe('USD')
    })
  })
})
