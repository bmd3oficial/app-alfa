import { z } from 'zod'

/**
 * Branded type for Contract ID.
 * Prevents accidentally mixing contract IDs with other numeric IDs.
 */
export const ContractIdSchema = z.number().int().positive().brand<'ContractId'>()
export type ContractId = z.infer<typeof ContractIdSchema>

export function createContractId(id: number): ContractId {
  return ContractIdSchema.parse(id)
}
