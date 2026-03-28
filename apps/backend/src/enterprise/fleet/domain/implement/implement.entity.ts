import { z } from 'zod'
import { type AnttStatus, AnttStatusSchema } from './value-objects/antt-status.vo'
import { ChassisSchema } from './value-objects/chassis.vo'
import { ImplementIdSchema } from './value-objects/implement-id.vo'
import { type IpvaStatus, IpvaStatusSchema } from './value-objects/ipva-status.vo'

export const ImplementSchema = z.object({
  id: ImplementIdSchema,
  model: z.string().nullable().optional(),
  manufacturer: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  plate: z.string().nullable().optional(),
  chassis: ChassisSchema,
  renavam: z.string().nullable().optional(),
  year: z.number().int().nullable().optional(),
  ipvaStatus: IpvaStatusSchema.nullable().optional(),
  ipvaValidUntil: z.date().nullable().optional(),
  anttStatus: AnttStatusSchema.nullable().optional(),
  anttValidUntil: z.date().nullable().optional(),
  vehicleId: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  status: z.enum(['Ativo', 'Inativo']).default('Ativo'),
  createdAt: z.date(),
  updatedAt: z.date(),
  deletedAt: z.date().nullable().optional(),
})

export type Implement = z.infer<typeof ImplementSchema>

// CreateImplementData doesn't use branded types (validated in controller)
export interface CreateImplementData {
  model?: string | null
  manufacturer?: string | null
  type?: string | null
  plate?: string | null
  chassis: string
  renavam?: string | null
  year?: number | null
  ipvaValidUntil?: Date | null
  anttValidUntil?: Date | null
  ipvaStatus?: IpvaStatus | null
  anttStatus?: AnttStatus | null
  vehicleId?: string | null
  notes?: string | null
  status?: 'Ativo' | 'Inativo'
}

// UpdateImplementData is partial (all fields optional)
export type UpdateImplementData = Partial<CreateImplementData>
