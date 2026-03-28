import type { ActivityLog, ListActivityLogsInput } from '../../domain/activity-log.entity'
import type { ActivityLogRepository } from '../../domain/activity-log.repository'

export interface ExportActivityLogsUseCaseInput {
  format: 'csv' | 'json'
  entity?: string
  action?: string
  entityId?: string
  from?: string // ISO date string
  to?: string // ISO date string
}

export interface ExportActivityLogsUseCaseResult {
  content: string
  contentType: string
  filename: string
}

export class ExportActivityLogsUseCase {
  constructor(private readonly activityLogRepository: ActivityLogRepository) {}

  async execute(input: ExportActivityLogsUseCaseInput): Promise<ExportActivityLogsUseCaseResult> {
    const repositoryInput: Omit<ListActivityLogsInput, 'limit' | 'offset'> = {
      entity: input.entity,
      action: input.action,
      entityId: input.entityId,
      from: input.from ? new Date(input.from) : undefined,
      to: input.to ? new Date(input.to) : undefined,
    }

    const logs = await this.activityLogRepository.findAllForExport(repositoryInput)
    const timestamp = new Date().toISOString().split('T')[0]

    if (input.format === 'csv') {
      return {
        content: this.convertToCsv(logs),
        contentType: 'text/csv',
        filename: `activity-logs-${timestamp}.csv`,
      }
    }

    return {
      content: JSON.stringify(logs, null, 2),
      contentType: 'application/json',
      filename: `activity-logs-${timestamp}.json`,
    }
  }

  private convertToCsv(logs: ActivityLog[]): string {
    const headers = [
      'ID',
      'Event ID',
      'Action',
      'Entity',
      'Entity ID',
      'Occurred On',
      'Created At',
      'Details',
    ]
    const rows = logs.map((log) => [
      log.id.toString(),
      log.eventId,
      log.action,
      log.entity,
      log.entityId ?? '',
      log.occurredOn.toISOString(),
      log.createdAt.toISOString(),
      log.details ? JSON.stringify(log.details).replace(/"/g, '""') : '',
    ])

    const csvRows = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
    ]

    return csvRows.join('\n')
  }
}
