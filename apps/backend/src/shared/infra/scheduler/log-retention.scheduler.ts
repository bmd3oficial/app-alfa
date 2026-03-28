import type { CleanupSystemLogsUseCase } from '@/system-logs/application/use-cases/cleanup-system-logs.use-case'
import { createContextLogger } from '@/shared/infra/logging/logger'

const log = createContextLogger('LogRetentionScheduler')

const ONE_DAY_MS = 24 * 60 * 60 * 1000

export interface LogRetentionSchedulerConfig {
  retentionDays: number
  intervalMs?: number // defaults to ONE_DAY_MS
}

export class LogRetentionScheduler {
  private timer: ReturnType<typeof setInterval> | null = null
  private isExecuting = false

  constructor(
    private readonly cleanupUseCase: CleanupSystemLogsUseCase,
    private readonly config: LogRetentionSchedulerConfig
  ) {}

  start(): void {
    if (this.timer) return // already running

    const intervalMs = this.config.intervalMs ?? ONE_DAY_MS

    // Run immediately on start, then on interval
    this.runCleanup()

    this.timer = setInterval(() => this.runCleanup(), intervalMs)
    this.timer.unref() // Don't prevent process from exiting

    log.info(
      { retentionDays: this.config.retentionDays, intervalMs },
      'Log retention scheduler started'
    )
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
      log.info('Log retention scheduler stopped')
    }
  }

  isRunning(): boolean {
    return this.timer !== null
  }

  private async runCleanup(): Promise<void> {
    if (this.isExecuting) {
      log.warn('Skipping cleanup - previous run still in progress')
      return
    }
    this.isExecuting = true
    try {
      const result = await this.cleanupUseCase.execute({
        daysToKeep: this.config.retentionDays,
      })
      if (result.deletedCount > 0) {
        log.info(
          { deletedCount: result.deletedCount, olderThan: result.olderThan.toISOString() },
          'Log retention cleanup completed'
        )
      }
    } catch (error) {
      log.error({ err: error }, 'Log retention cleanup failed')
    } finally {
      this.isExecuting = false
    }
  }
}
