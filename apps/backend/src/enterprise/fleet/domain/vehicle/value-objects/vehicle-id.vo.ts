import { z } from 'zod'

// VehicleId accepts serial integers as strings (not UUIDs)
// Database uses SERIAL (1, 2, 3...) not UUID
export const VehicleIdSchema = z.string().min(1).brand<'VehicleId'>()
export type VehicleId = z.infer<typeof VehicleIdSchema>
