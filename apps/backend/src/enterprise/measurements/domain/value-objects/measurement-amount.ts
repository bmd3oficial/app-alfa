import { z } from 'zod'

/**
 * Value Object representing the calculated amounts for a measurement.
 * All monetary values are stored as decimal strings for precision.
 */
export const MeasurementAmountSchema = z.object({
  /** Total amount to pay (before taxes) */
  amountToPay: z.string(),
  /** ISS tax amount */
  iss: z.string(),
  /** IR tax amount */
  ir: z.string(),
  /** ISS aliquot rate used (same as issRate for compatibility) */
  aliquot: z.string(),
  /** Price per ton frozen from contract (null if not TONELADA type) */
  pricePerTon: z.string().nullable(),
  /** ISS rate used for calculation */
  issRate: z.string(),
  /** IR rate used for calculation */
  irRate: z.string(),
})

export type MeasurementAmount = z.infer<typeof MeasurementAmountSchema>
