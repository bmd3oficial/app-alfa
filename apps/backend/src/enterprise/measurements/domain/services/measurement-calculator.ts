import Decimal from 'decimal.js'
import { InvalidContractTypeError, NegativeDistanceError } from '../errors/calculation.errors'
import type { MeasurementAmount } from '../value-objects/measurement-amount'

// ============================================
// TYPES
// ============================================

export type ContractType = 'TONELADA' | 'FIXO' | 'VIAGEM'

export interface ContractPricing {
  unitType: ContractType
  /** Price per ton (for TONELADA type) */
  pricePerTon: string | null
  /** Price per km driven (for FIXO type) */
  valorKmRodado: string | null
  /** Fixed trip value (for VIAGEM type) */
  valorViagem: string | null
  /** ISS tax rate. Default: 5.00 */
  issRate: string | null
  /** IR tax rate. Default: 1.50 */
  irRate: string | null
}

export interface MeasurementData {
  /** Net weight in tons (for TONELADA type) */
  netWeight?: string | null
  /** Initial km reading (for FIXO type) */
  kmInicial?: string | null
  /** Final km reading (for FIXO type) */
  kmFinal?: string | null
}

// ============================================
// CONSTANTS
// ============================================

const DEFAULT_ISS_RATE = '5.00'
const DEFAULT_IR_RATE = '1.50'
const DECIMAL_PLACES = 2

// ============================================
// INDIVIDUAL FORMULAS (AL-119, AL-120, AL-121)
// ============================================

/**
 * AL-119: TONELADA formula
 * amount = net_weight × price_per_ton
 */
export function calculateTonelada(
  netWeight: string | null | undefined,
  pricePerTon: string | null | undefined
): Decimal {
  const weight = new Decimal(netWeight || '0')
  const price = new Decimal(pricePerTon || '0')
  return weight.times(price)
}

/**
 * AL-120: FIXO formula (km driven)
 * amount = (km_final - km_inicial) × valor_km_rodado
 *
 * @throws NegativeDistanceError if km_final < km_inicial
 */
export function calculateFixo(
  kmInicial: string | null | undefined,
  kmFinal: string | null | undefined,
  valorKmRodado: string | null | undefined
): Decimal {
  const inicial = new Decimal(kmInicial || '0')
  const final = new Decimal(kmFinal || '0')
  const distance = final.minus(inicial)

  if (distance.isNegative()) {
    throw new NegativeDistanceError(kmInicial || '0', kmFinal || '0')
  }

  const pricePerKm = new Decimal(valorKmRodado || '0')
  return distance.times(pricePerKm)
}

/**
 * AL-121: VIAGEM formula
 * amount = valor_viagem (fixed trip value)
 */
export function calculateViagem(valorViagem: string | null | undefined): Decimal {
  return new Decimal(valorViagem || '0')
}

// ============================================
// TAX CALCULATIONS
// ============================================

/**
 * Calculate ISS tax amount.
 * ISS = amount × (issRate / 100)
 */
export function calculateIss(amount: Decimal, issRate: string | null): Decimal {
  const rate = new Decimal(issRate || DEFAULT_ISS_RATE)
  return amount.times(rate).dividedBy(100)
}

/**
 * Calculate IR tax amount.
 * IR = amount × (irRate / 100)
 */
export function calculateIr(amount: Decimal, irRate: string | null): Decimal {
  const rate = new Decimal(irRate || DEFAULT_IR_RATE)
  return amount.times(rate).dividedBy(100)
}

// ============================================
// AL-118: MAIN CALCULATOR
// ============================================

/**
 * Calculates measurement values based on contract type.
 *
 * @param contract - Contract pricing data
 * @param measurement - Measurement data (weight, km, etc.)
 * @returns MeasurementAmount with all calculated values
 * @throws InvalidContractTypeError if contract type is invalid
 * @throws NegativeDistanceError if km_final < km_inicial (for FIXO type)
 */
export function calculateMeasurementAmount(
  contract: ContractPricing,
  measurement: MeasurementData
): MeasurementAmount {
  let amountToPay: Decimal

  // Determine formula based on contract type
  switch (contract.unitType) {
    case 'TONELADA':
      amountToPay = calculateTonelada(measurement.netWeight, contract.pricePerTon)
      break

    case 'FIXO':
      amountToPay = calculateFixo(
        measurement.kmInicial,
        measurement.kmFinal,
        contract.valorKmRodado
      )
      break

    case 'VIAGEM':
      amountToPay = calculateViagem(contract.valorViagem)
      break

    default:
      throw new InvalidContractTypeError(contract.unitType as string)
  }

  // Calculate taxes
  const iss = calculateIss(amountToPay, contract.issRate)
  const ir = calculateIr(amountToPay, contract.irRate)
  const issRate = contract.issRate || DEFAULT_ISS_RATE
  const irRate = contract.irRate || DEFAULT_IR_RATE

  // Return rounded result
  return {
    amountToPay: amountToPay.toFixed(DECIMAL_PLACES),
    iss: iss.toFixed(DECIMAL_PLACES),
    ir: ir.toFixed(DECIMAL_PLACES),
    aliquot: issRate,
    pricePerTon: contract.unitType === 'TONELADA' ? contract.pricePerTon : null,
    issRate,
    irRate,
  }
}

/**
 * Recalculates values when measurement data changes.
 * Useful for updating existing measurements.
 *
 * @param contract - Contract pricing data
 * @param oldMeasurement - Previous measurement data
 * @param newMeasurement - New measurement data
 * @returns Object with old, new amounts and the difference
 */
export function recalculateMeasurementAmount(
  contract: ContractPricing,
  oldMeasurement: MeasurementData,
  newMeasurement: MeasurementData
): {
  oldAmount: MeasurementAmount
  newAmount: MeasurementAmount
  difference: string
} {
  const oldAmount = calculateMeasurementAmount(contract, oldMeasurement)
  const newAmount = calculateMeasurementAmount(contract, newMeasurement)

  const oldValue = new Decimal(oldAmount.amountToPay)
  const newValue = new Decimal(newAmount.amountToPay)
  const difference = newValue.minus(oldValue)

  return {
    oldAmount,
    newAmount,
    difference: difference.toFixed(DECIMAL_PLACES),
  }
}
