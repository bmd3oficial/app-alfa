import { describe, expect, it } from 'bun:test'
import type { OperationStatus } from '@/enterprise/operations/domain/operation.entity'
import { isValidStatusTransition } from '@/enterprise/operations/domain/operation.entity'

describe('isValidStatusTransition', () => {
  it('allows Planejada -> Em Andamento', () => {
    expect(isValidStatusTransition('Planejada', 'Em Andamento')).toBe(true)
  })

  it('allows Planejada -> Cancelada', () => {
    expect(isValidStatusTransition('Planejada', 'Cancelada')).toBe(true)
  })

  it('allows Em Andamento -> Concluída', () => {
    expect(isValidStatusTransition('Em Andamento', 'Concluída')).toBe(true)
  })

  it('allows Em Andamento -> Cancelada', () => {
    expect(isValidStatusTransition('Em Andamento', 'Cancelada')).toBe(true)
  })

  it('rejects Planejada -> Concluída (must go through Em Andamento)', () => {
    expect(isValidStatusTransition('Planejada', 'Concluída')).toBe(false)
  })

  it('rejects Concluída -> any status (terminal state)', () => {
    const targets: OperationStatus[] = ['Planejada', 'Em Andamento', 'Cancelada']
    for (const target of targets) {
      expect(isValidStatusTransition('Concluída', target)).toBe(false)
    }
  })

  it('rejects Cancelada -> any status (terminal state)', () => {
    const targets: OperationStatus[] = ['Planejada', 'Em Andamento', 'Concluída']
    for (const target of targets) {
      expect(isValidStatusTransition('Cancelada', target)).toBe(false)
    }
  })

  it('rejects Em Andamento -> Planejada (no backward transition)', () => {
    expect(isValidStatusTransition('Em Andamento', 'Planejada')).toBe(false)
  })
})
