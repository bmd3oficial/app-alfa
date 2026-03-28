import type { Database } from '@/shared/infra/database/connection'
// System Logs
import { CleanupSystemLogsUseCase } from '../application/use-cases/cleanup-system-logs.use-case'
import { CountSystemLogsUseCase } from '../application/use-cases/count-system-logs.use-case'
import { DeleteSystemLogUseCase } from '../application/use-cases/delete-system-log.use-case'
// Activity Logs
import { ExportActivityLogsUseCase } from '../application/use-cases/export-activity-logs.use-case'
import { GetLogFiltersUseCase } from '../application/use-cases/get-log-filters.use-case'
import { GetSystemLogUseCase } from '../application/use-cases/get-system-log.use-case'
import { GetSystemLogActionsUseCase } from '../application/use-cases/get-system-log-actions.use-case'
import { GetSystemLogModulesUseCase } from '../application/use-cases/get-system-log-modules.use-case'
import { ListActivityLogsUseCase } from '../application/use-cases/list-activity-logs.use-case'
import { ListSystemLogsUseCase } from '../application/use-cases/list-system-logs.use-case'
import { DrizzleActivityLogRepository } from './repositories/drizzle-activity-log.repository'
import { DrizzleSystemLogRepository } from './repositories/drizzle-system-log.repository'

/**
 * Factory function to create Logs dependencies.
 * Follows the same pattern as other bounded contexts.
 */
export function createLogsDependencies(db: Database) {
  const activityLogRepository = new DrizzleActivityLogRepository(db)
  const systemLogRepository = new DrizzleSystemLogRepository(db)

  return {
    repositories: {
      activityLog: activityLogRepository,
      systemLog: systemLogRepository,
    },
    useCases: {
      // Activity Logs
      listActivityLogs: new ListActivityLogsUseCase(activityLogRepository),
      exportActivityLogs: new ExportActivityLogsUseCase(activityLogRepository),
      getLogFilters: new GetLogFiltersUseCase(activityLogRepository),
      // System Logs (AL-198 to AL-204)
      listSystemLogs: new ListSystemLogsUseCase(systemLogRepository),
      countSystemLogs: new CountSystemLogsUseCase(systemLogRepository),
      getSystemLog: new GetSystemLogUseCase(systemLogRepository),
      getSystemLogModules: new GetSystemLogModulesUseCase(systemLogRepository),
      getSystemLogActions: new GetSystemLogActionsUseCase(systemLogRepository),
      deleteSystemLog: new DeleteSystemLogUseCase(systemLogRepository),
      cleanupSystemLogs: new CleanupSystemLogsUseCase(systemLogRepository),
    },
  }
}

export type LogsDependencies = ReturnType<typeof createLogsDependencies>
