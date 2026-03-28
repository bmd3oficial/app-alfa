import { SystemLogNotFoundError } from '@/system-logs/domain/errors/system-log.errors'
import type { SystemLogRepository } from '@/system-logs/domain/system-log.repository'

export interface DeleteSystemLogInput {
  id: number
}

export interface DeleteSystemLogOutput {
  deleted: boolean
  id: number
}

export class DeleteSystemLogUseCase {
  constructor(private readonly repository: SystemLogRepository) {}

  async execute(input: DeleteSystemLogInput): Promise<DeleteSystemLogOutput> {
    const existing = await this.repository.findById(input.id)

    if (!existing) {
      throw new SystemLogNotFoundError(input.id)
    }

    const deleted = await this.repository.delete(input.id)

    return { deleted, id: input.id }
  }
}
