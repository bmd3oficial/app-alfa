import { InvalidContractDatesError, InvalidUnitTypeError } from '../errors/contract.errors'
import { isValidUnitType } from '../value-objects/unit-type'

/**
 * Domain service for contract validation logic.
 *
 * Centralizes validation rules that are used across multiple use cases
 * (create and update) to ensure consistency and DRY principle.
 */

/**
 * Validates that the unit type is one of the allowed values.
 *
 * @param unitType - The unit type to validate (can be null/undefined)
 * @throws InvalidUnitTypeError if the unit type is provided but invalid
 */
export function validateUnitType(unitType: string | null | undefined): void {
  if (unitType && !isValidUnitType(unitType)) {
    throw new InvalidUnitTypeError(unitType)
  }
}

/**
 * Validates that contract dates are in the correct order.
 *
 * @param startDate - Contract start date
 * @param endDate - Contract end date
 * @throws InvalidContractDatesError if endDate is not after startDate
 */
export function validateContractDates(startDate: Date, endDate: Date): void {
  if (endDate <= startDate) {
    throw new InvalidContractDatesError()
  }
}

/**
 * Validates contract dates when only some dates are being updated.
 * Compares effective dates (new values if provided, else existing values).
 *
 * @param effectiveStartDate - The effective start date (new or existing)
 * @param effectiveEndDate - The effective end date (new or existing)
 * @throws InvalidContractDatesError if effectiveEndDate is not after effectiveStartDate
 */
export function validateEffectiveContractDates(
  effectiveStartDate: Date,
  effectiveEndDate: Date
): void {
  if (effectiveEndDate <= effectiveStartDate) {
    throw new InvalidContractDatesError()
  }
}
