export type OperationStatus = 'Planejada' | 'Em Andamento' | 'Concluída' | 'Cancelada'

export interface Operation {
  id: number
  title: string
  description: string | null
  status: OperationStatus
  plannedDate: Date
  startedAt: Date | null
  completedAt: Date | null
  cancelledAt: Date | null
  driverId: number | null
  vehicleId: number | null
  clientId: number | null
  contractId: number | null
  route: string | null
  origin: string | null
  destination: string | null
  notes: string | null
  cancellationReason: string | null
  createdAt: Date
  updatedAt: Date
}

/**
 * Valid status transitions for operations.
 * Planejada -> Em Andamento -> Concluída
 * Planejada -> Cancelada
 * Em Andamento -> Cancelada
 */
const VALID_TRANSITIONS: Record<OperationStatus, OperationStatus[]> = {
  Planejada: ['Em Andamento', 'Cancelada'],
  'Em Andamento': ['Concluída', 'Cancelada'],
  Concluída: [],
  Cancelada: [],
}

export function isValidStatusTransition(from: OperationStatus, to: OperationStatus): boolean {
  return VALID_TRANSITIONS[from].includes(to)
}
