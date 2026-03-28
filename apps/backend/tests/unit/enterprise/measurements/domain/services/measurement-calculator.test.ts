import { describe, expect, it } from 'bun:test'
import Decimal from 'decimal.js'
import {
  InvalidContractTypeError,
  NegativeDistanceError,
} from '@/enterprise/measurements/domain/errors/calculation.errors'
import {
  type ContractPricing,
  calculateFixo,
  calculateIr,
  calculateIss,
  calculateMeasurementAmount,
  calculateTonelada,
  calculateViagem,
  type MeasurementData,
  recalculateMeasurementAmount,
} from '@/enterprise/measurements/domain/services/measurement-calculator'

describe('MeasurementCalculator', () => {
  describe('calculateTonelada (AL-119)', () => {
    it('calculates correctly: 2.5 ton × R$150/ton = R$375', () => {
      const result = calculateTonelada('2.5', '150.00')
      expect(result.toFixed(2)).toBe('375.00')
    })

    it('handles decimal precision: 1.234 ton × R$100.50/ton = R$124.017', () => {
      const result = calculateTonelada('1.234', '100.50')
      expect(result.toFixed(3)).toBe('124.017')
    })

    it('returns 0 if weight is null', () => {
      const result = calculateTonelada(null, '150.00')
      expect(result.toFixed(2)).toBe('0.00')
    })

    it('returns 0 if weight is undefined', () => {
      const result = calculateTonelada(undefined, '150.00')
      expect(result.toFixed(2)).toBe('0.00')
    })

    it('returns 0 if pricePerTon is null', () => {
      const result = calculateTonelada('2.5', null)
      expect(result.toFixed(2)).toBe('0.00')
    })

    it('returns 0 if both values are null', () => {
      const result = calculateTonelada(null, null)
      expect(result.toFixed(2)).toBe('0.00')
    })
  })

  describe('calculateFixo (AL-120)', () => {
    it('calculates correctly: (350 - 100) × R$2.50 = R$625', () => {
      const result = calculateFixo('100.00', '350.00', '2.50')
      expect(result.toFixed(2)).toBe('625.00')
    })

    it('handles decimal km values: (150.5 - 100.3) × R$3.00 = R$150.6', () => {
      const result = calculateFixo('100.3', '150.5', '3.00')
      expect(result.toFixed(2)).toBe('150.60')
    })

    it('returns 0 for zero distance', () => {
      const result = calculateFixo('100.00', '100.00', '2.50')
      expect(result.toFixed(2)).toBe('0.00')
    })

    it('throws NegativeDistanceError if distance is negative', () => {
      expect(() => calculateFixo('350.00', '100.00', '2.50')).toThrow(NegativeDistanceError)
    })

    it('includes km values in error message', () => {
      try {
        calculateFixo('350.00', '100.00', '2.50')
        expect(true).toBe(false) // Should not reach here
      } catch (error) {
        expect(error).toBeInstanceOf(NegativeDistanceError)
        expect((error as NegativeDistanceError).message).toContain('350.00')
        expect((error as NegativeDistanceError).message).toContain('100.00')
      }
    })

    it('handles null kmInicial', () => {
      const result = calculateFixo(null, '100.00', '2.50')
      expect(result.toFixed(2)).toBe('250.00')
    })

    it('handles null valorKmRodado', () => {
      const result = calculateFixo('0', '100.00', null)
      expect(result.toFixed(2)).toBe('0.00')
    })
  })

  describe('calculateViagem (AL-121)', () => {
    it('returns the fixed trip value', () => {
      const result = calculateViagem('500.00')
      expect(result.toFixed(2)).toBe('500.00')
    })

    it('handles decimal values', () => {
      const result = calculateViagem('1234.56')
      expect(result.toFixed(2)).toBe('1234.56')
    })

    it('returns 0 if valorViagem is null', () => {
      const result = calculateViagem(null)
      expect(result.toFixed(2)).toBe('0.00')
    })

    it('returns 0 if valorViagem is undefined', () => {
      const result = calculateViagem(undefined)
      expect(result.toFixed(2)).toBe('0.00')
    })
  })

  describe('calculateIss', () => {
    it('calculates ISS: R$1000 × 5% = R$50', () => {
      const amount = new Decimal('1000.00')
      const result = calculateIss(amount, '5.00')
      expect(result.toFixed(2)).toBe('50.00')
    })

    it('uses default rate (5%) if issRate is null', () => {
      const amount = new Decimal('1000.00')
      const result = calculateIss(amount, null)
      expect(result.toFixed(2)).toBe('50.00')
    })

    it('handles custom ISS rates', () => {
      const amount = new Decimal('1000.00')
      const result = calculateIss(amount, '3.50')
      expect(result.toFixed(2)).toBe('35.00')
    })
  })

  describe('calculateIr', () => {
    it('calculates IR: R$1000 × 1.5% = R$15', () => {
      const amount = new Decimal('1000.00')
      const result = calculateIr(amount, '1.50')
      expect(result.toFixed(2)).toBe('15.00')
    })

    it('uses default rate (1.5%) if irRate is null', () => {
      const amount = new Decimal('1000.00')
      const result = calculateIr(amount, null)
      expect(result.toFixed(2)).toBe('15.00')
    })

    it('handles custom IR rates', () => {
      const amount = new Decimal('1000.00')
      const result = calculateIr(amount, '2.00')
      expect(result.toFixed(2)).toBe('20.00')
    })
  })

  describe('calculateMeasurementAmount (AL-118)', () => {
    describe('TONELADA type', () => {
      it('calculates amount + ISS + IR correctly', () => {
        const contract: ContractPricing = {
          unitType: 'TONELADA',
          pricePerTon: '150.00',
          valorKmRodado: null,
          valorViagem: null,
          issRate: '5.00',
          irRate: '1.50',
        }
        const measurement: MeasurementData = { netWeight: '2.50' }

        const result = calculateMeasurementAmount(contract, measurement)

        expect(result.amountToPay).toBe('375.00')
        expect(result.iss).toBe('18.75') // 375 × 5%
        expect(result.ir).toBe('5.63') // 375 × 1.5% = 5.625 rounded
        expect(result.aliquot).toBe('5.00')
        expect(result.pricePerTon).toBe('150.00')
        expect(result.issRate).toBe('5.00')
        expect(result.irRate).toBe('1.50')
      })

      it('preserves pricePerTon for historical tracking', () => {
        const contract: ContractPricing = {
          unitType: 'TONELADA',
          pricePerTon: '200.00',
          valorKmRodado: null,
          valorViagem: null,
          issRate: null,
          irRate: null,
        }
        const measurement: MeasurementData = { netWeight: '1.00' }

        const result = calculateMeasurementAmount(contract, measurement)

        expect(result.pricePerTon).toBe('200.00')
      })

      it('uses default tax rates when null', () => {
        const contract: ContractPricing = {
          unitType: 'TONELADA',
          pricePerTon: '100.00',
          valorKmRodado: null,
          valorViagem: null,
          issRate: null,
          irRate: null,
        }
        const measurement: MeasurementData = { netWeight: '10.00' }

        const result = calculateMeasurementAmount(contract, measurement)

        expect(result.amountToPay).toBe('1000.00')
        expect(result.iss).toBe('50.00') // Default 5%
        expect(result.ir).toBe('15.00') // Default 1.5%
        expect(result.issRate).toBe('5.00')
        expect(result.irRate).toBe('1.50')
      })
    })

    describe('FIXO type', () => {
      it('calculates amount + ISS + IR correctly', () => {
        const contract: ContractPricing = {
          unitType: 'FIXO',
          pricePerTon: null,
          valorKmRodado: '2.50',
          valorViagem: null,
          issRate: '5.00',
          irRate: '1.50',
        }
        const measurement: MeasurementData = {
          kmInicial: '100.00',
          kmFinal: '350.00',
        }

        const result = calculateMeasurementAmount(contract, measurement)

        expect(result.amountToPay).toBe('625.00') // 250km × R$2.50
        expect(result.iss).toBe('31.25') // 625 × 5%
        expect(result.ir).toBe('9.38') // 625 × 1.5% = 9.375 rounded
        expect(result.pricePerTon).toBeNull()
      })

      it('throws NegativeDistanceError for invalid km values', () => {
        const contract: ContractPricing = {
          unitType: 'FIXO',
          pricePerTon: null,
          valorKmRodado: '2.50',
          valorViagem: null,
          issRate: '5.00',
          irRate: '1.50',
        }
        const measurement: MeasurementData = {
          kmInicial: '350.00',
          kmFinal: '100.00',
        }

        expect(() => calculateMeasurementAmount(contract, measurement)).toThrow(
          NegativeDistanceError
        )
      })
    })

    describe('VIAGEM type', () => {
      it('uses fixed trip value', () => {
        const contract: ContractPricing = {
          unitType: 'VIAGEM',
          pricePerTon: null,
          valorKmRodado: null,
          valorViagem: '500.00',
          issRate: '5.00',
          irRate: '1.50',
        }
        const measurement: MeasurementData = {}

        const result = calculateMeasurementAmount(contract, measurement)

        expect(result.amountToPay).toBe('500.00')
        expect(result.iss).toBe('25.00') // 500 × 5%
        expect(result.ir).toBe('7.50') // 500 × 1.5%
        expect(result.pricePerTon).toBeNull()
      })
    })

    describe('Invalid contract type', () => {
      it('throws InvalidContractTypeError for unknown type', () => {
        const contract = {
          unitType: 'INVALID' as const,
          pricePerTon: null,
          valorKmRodado: null,
          valorViagem: null,
          issRate: null,
          irRate: null,
        } as unknown as ContractPricing

        expect(() => calculateMeasurementAmount(contract, {})).toThrow(InvalidContractTypeError)
      })

      it('includes the invalid type in error message', () => {
        const contract = {
          unitType: 'UNKNOWN_TYPE' as const,
          pricePerTon: null,
          valorKmRodado: null,
          valorViagem: null,
          issRate: null,
          irRate: null,
        } as unknown as ContractPricing

        try {
          calculateMeasurementAmount(contract, {})
          expect(true).toBe(false) // Should not reach here
        } catch (error) {
          expect(error).toBeInstanceOf(InvalidContractTypeError)
          expect((error as InvalidContractTypeError).message).toContain('UNKNOWN_TYPE')
        }
      })
    })
  })

  describe('recalculateMeasurementAmount', () => {
    it('calculates positive difference when amount increases', () => {
      const contract: ContractPricing = {
        unitType: 'TONELADA',
        pricePerTon: '100.00',
        valorKmRodado: null,
        valorViagem: null,
        issRate: '5.00',
        irRate: '1.50',
      }
      const oldMeasurement: MeasurementData = { netWeight: '2.00' } // R$200
      const newMeasurement: MeasurementData = { netWeight: '3.00' } // R$300

      const result = recalculateMeasurementAmount(contract, oldMeasurement, newMeasurement)

      expect(result.oldAmount.amountToPay).toBe('200.00')
      expect(result.newAmount.amountToPay).toBe('300.00')
      expect(result.difference).toBe('100.00')
    })

    it('calculates negative difference when amount decreases', () => {
      const contract: ContractPricing = {
        unitType: 'TONELADA',
        pricePerTon: '100.00',
        valorKmRodado: null,
        valorViagem: null,
        issRate: '5.00',
        irRate: '1.50',
      }
      const oldMeasurement: MeasurementData = { netWeight: '5.00' } // R$500
      const newMeasurement: MeasurementData = { netWeight: '3.00' } // R$300

      const result = recalculateMeasurementAmount(contract, oldMeasurement, newMeasurement)

      expect(result.oldAmount.amountToPay).toBe('500.00')
      expect(result.newAmount.amountToPay).toBe('300.00')
      expect(result.difference).toBe('-200.00')
    })

    it('calculates zero difference when amounts are equal', () => {
      const contract: ContractPricing = {
        unitType: 'VIAGEM',
        pricePerTon: null,
        valorKmRodado: null,
        valorViagem: '500.00',
        issRate: '5.00',
        irRate: '1.50',
      }
      const oldMeasurement: MeasurementData = {}
      const newMeasurement: MeasurementData = {}

      const result = recalculateMeasurementAmount(contract, oldMeasurement, newMeasurement)

      expect(result.difference).toBe('0.00')
    })

    it('works with FIXO contract type', () => {
      const contract: ContractPricing = {
        unitType: 'FIXO',
        pricePerTon: null,
        valorKmRodado: '2.00',
        valorViagem: null,
        issRate: '5.00',
        irRate: '1.50',
      }
      const oldMeasurement: MeasurementData = {
        kmInicial: '0',
        kmFinal: '100.00',
      } // R$200
      const newMeasurement: MeasurementData = {
        kmInicial: '0',
        kmFinal: '150.00',
      } // R$300

      const result = recalculateMeasurementAmount(contract, oldMeasurement, newMeasurement)

      expect(result.oldAmount.amountToPay).toBe('200.00')
      expect(result.newAmount.amountToPay).toBe('300.00')
      expect(result.difference).toBe('100.00')
    })
  })
})
