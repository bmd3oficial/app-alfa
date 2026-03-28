import { z } from 'zod'
import { type DocumentStatus, DocumentStatusSchema } from './value-objects/document-status.vo'
import { PlacaSchema } from './value-objects/placa.vo'
import { VehicleIdSchema } from './value-objects/vehicle-id.vo'

export const VehicleSchema = z.object({
  id: VehicleIdSchema,
  plate: PlacaSchema,
  chassis: z.string().min(1, 'Chassis is required'),
  type: z.string().min(1, 'Type is required'),
  category: z.string().nullable().optional(),
  model: z.string().min(1, 'Model is required'),
  manufactureYear: z
    .number()
    .int()
    .min(1900)
    .max(new Date().getFullYear() + 1),
  modelYear: z
    .number()
    .int()
    .min(1900)
    .max(new Date().getFullYear() + 1),
  ipvaStatus: DocumentStatusSchema.nullable().optional(),
  ipvaValidUntil: z.date().nullable().optional(),
  anttStatus: DocumentStatusSchema.nullable().optional(),
  anttValidUntil: z.date().nullable().optional(),
  tachographStatus: DocumentStatusSchema.nullable().optional(),
  tachographValidUntil: z.date().nullable().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
  deletedAt: z.date().nullable().optional(),
})

export type Vehicle = z.infer<typeof VehicleSchema>

// CreateVehicleData doesn't use branded Placa type (validated in controller)
export interface CreateVehicleData {
  plate: string
  chassis: string
  type: string
  category?: string | null
  model: string
  manufactureYear: number
  modelYear: number
  ipvaValidUntil?: Date | null
  anttValidUntil?: Date | null
  tachographValidUntil?: Date | null
  ipvaStatus?: DocumentStatus | null
  anttStatus?: DocumentStatus | null
  tachographStatus?: DocumentStatus | null
}

// UpdateVehicleData is partial (all fields optional)
export type UpdateVehicleData = Partial<CreateVehicleData>
