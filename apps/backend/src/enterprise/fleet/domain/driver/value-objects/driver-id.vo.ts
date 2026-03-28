import { z } from 'zod'

/**
 * DriverId Value Object
 *
 * Branded type for driver IDs. Uses string (serial from database), not UUID.
 *
 * @example
 * const driverId: DriverId = '123'
 */
export const DriverIdSchema = z.string().brand<'DriverId'>()

export type DriverId = z.infer<typeof DriverIdSchema>
