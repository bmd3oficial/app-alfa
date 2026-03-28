import { z } from 'zod'

/**
 * CNH Category Value Object
 *
 * Brazilian driver's license categories according to CTB (Código de Trânsito Brasileiro).
 *
 * Categories:
 * - A: Motorcycles, scooters
 * - B: Cars up to 3,500kg (8 passengers)
 * - C: Trucks over 3,500kg
 * - D: Buses (over 8 passengers)
 * - E: Trucks with trailers
 * - AB: Motorcycles + cars
 * - AC: Motorcycles + trucks
 * - AD: Motorcycles + buses
 * - AE: Motorcycles + trucks with trailers
 *
 * @example
 * const category: CNHCategory = 'AB'
 */
export const CNHCategorySchema = z.enum(['A', 'B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE'])

export type CNHCategory = z.infer<typeof CNHCategorySchema>
