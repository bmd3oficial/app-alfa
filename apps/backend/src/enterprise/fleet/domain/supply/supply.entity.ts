import { z } from 'zod'

export const SupplySchema = z.object({
  id: z.number().int().positive(),
  supplierName: z.string().min(1, 'Supplier name is required'),
  suppliedAt: z.date(),
  vehiclePlate: z.string().min(1, 'Vehicle plate is required'),
  driverName: z.string().min(1, 'Driver name is required'),
  odometer: z.string().min(1, 'Odometer is required'),
  clientName: z.string().nullable().optional(),
  costCenterId: z.string().nullable().optional(),
  attachments: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  status: z.enum(['Ativo', 'Inativo']).default('Ativo'),
  createdAt: z.date(),
  updatedAt: z.date(),
})

export type Supply = z.infer<typeof SupplySchema>

export interface CreateSupplyData {
  supplierName: string
  suppliedAt: Date
  vehiclePlate: string
  driverName: string
  odometer: string
  clientName?: string | null
  costCenterId?: string | null
  attachments?: string | null
  notes?: string | null
  status?: 'Ativo' | 'Inativo'
}

export type UpdateSupplyData = Partial<CreateSupplyData>
