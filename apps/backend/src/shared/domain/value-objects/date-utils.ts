/**
 * Date parsing utilities for handling Date | string inputs.
 *
 * API inputs may come as ISO strings or Date objects depending on
 * the serialization context. These utilities provide a consistent
 * way to parse them to Date objects.
 */

/**
 * Parse a value that can be Date or string to Date.
 *
 * @param value - Date object or ISO date string
 * @returns Parsed Date object
 *
 * @example
 * parseDate(new Date())           // Date
 * parseDate('2024-01-15')         // Date
 * parseDate('2024-01-15T10:30:00') // Date
 */
export function parseDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value)
}

/**
 * Parse an optional/nullable date value.
 *
 * Handles three distinct cases:
 * - undefined → undefined (field not provided, should not update)
 * - null → null (explicitly set to null)
 * - Date | string → Date (valid value)
 *
 * @param value - Date, string, null, or undefined
 * @returns Parsed Date, null, or undefined preserving the semantic meaning
 *
 * @example
 * parseDateOptional(undefined)         // undefined - not provided
 * parseDateOptional(null)              // null - explicitly cleared
 * parseDateOptional(new Date())        // Date
 * parseDateOptional('2024-01-15')      // Date
 */
export function parseDateOptional(
  value: Date | string | null | undefined
): Date | null | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  return parseDate(value)
}
