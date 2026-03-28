/**
 * Unit type for contract quantity tracking.
 *
 * - TONELADA: Quantity measured in tons
 * - FIXO: Fixed price regardless of quantity
 * - VIAGEM: Price per trip/journey
 */
export type UnitType = 'TONELADA' | 'FIXO' | 'VIAGEM'

export const UNIT_TYPES = ['TONELADA', 'FIXO', 'VIAGEM'] as const

export function isValidUnitType(value: string): value is UnitType {
  return UNIT_TYPES.includes(value as UnitType)
}
