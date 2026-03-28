import { z } from 'zod'
import { CNHSchema } from './value-objects/cnh.vo'
import { type CNHCategory, CNHCategorySchema } from './value-objects/cnh-category.vo'
import { type CNHStatus, CNHStatusSchema } from './value-objects/cnh-status.vo'
import { CPFSchema } from './value-objects/cpf.vo'
import { DriverIdSchema } from './value-objects/driver-id.vo'

export const DriverSchema = z.object({
  id: DriverIdSchema,
  name: z.string().min(1, 'Nome é obrigatório'),
  cpf: CPFSchema,
  cnh: CNHSchema,
  cnhCategory: CNHCategorySchema,
  cnhValidUntil: z.date().nullable(),
  cnhStatus: CNHStatusSchema.nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  status: z.enum(['Ativo', 'Inativo']).default('Ativo'),
  createdAt: z.date(),
  updatedAt: z.date(),
  deletedAt: z.date().nullable().optional(),
})

export type Driver = z.infer<typeof DriverSchema>

// CreateDriverData doesn't use branded CPF/CNH types (validated in use case)
export interface CreateDriverData {
  name: string
  cpf: string
  cnh: string
  cnhCategory: CNHCategory
  cnhValidUntil: Date | null
  cnhStatus?: CNHStatus | null
  phone?: string | null
  email?: string | null
  status?: 'Ativo' | 'Inativo'
}

// UpdateDriverData is partial (all fields optional)
export type UpdateDriverData = Partial<CreateDriverData>
