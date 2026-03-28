import { z } from 'zod'

export const ChassisSchema = z.string().min(1, 'Chassi é obrigatório').brand<'Chassis'>()
export type Chassis = z.infer<typeof ChassisSchema>
