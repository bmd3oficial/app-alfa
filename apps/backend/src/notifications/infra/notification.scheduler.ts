import { and, eq, gte, lte } from 'drizzle-orm'
import type { Database } from '@/shared/infra/database/connection'
import { createContextLogger } from '@/shared/infra/logging/logger'
import { contracts } from '@/shared/infra/database/schema/contracts'
import { drivers, vehicles } from '@/shared/infra/database/schema/fleet'
import {
  permissionGroupPermissions,
  permissions,
  userPermissionGroups,
} from '@/shared/infra/database/schema/permissions'
import type { CreateNotificationUseCase } from '../application/use-cases/create-notification.use-case'

const log = createContextLogger('NotificationScheduler')

const ONE_DAY_MS = 24 * 60 * 60 * 1000
const DEFAULT_ALERT_DAYS = 30

export interface NotificationSchedulerConfig {
  intervalMs?: number
}

export class NotificationScheduler {
  private timer: ReturnType<typeof setInterval> | null = null
  private isExecuting = false

  constructor(
    private readonly db: Database,
    private readonly createNotification: CreateNotificationUseCase,
    private readonly config: NotificationSchedulerConfig = {}
  ) {}

  start(): void {
    if (this.timer) return

    const intervalMs = this.config.intervalMs ?? ONE_DAY_MS

    this.runChecks()

    this.timer = setInterval(() => this.runChecks(), intervalMs)
    this.timer.unref()

    log.info({ intervalMs }, 'Notification scheduler started')
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
      log.info('Notification scheduler stopped')
    }
  }

  isRunning(): boolean {
    return this.timer !== null
  }

  private async runChecks(): Promise<void> {
    if (this.isExecuting) {
      log.warn('Skipping checks - previous run still in progress')
      return
    }
    this.isExecuting = true
    try {
      await Promise.all([
        this.checkExpiringContracts(),
        this.checkExpiringVehicleDocs(),
        this.checkExpiringDriverCnh(),
      ])
    } catch (error) {
      log.error({ err: error }, 'Notification scheduler check failed')
    } finally {
      this.isExecuting = false
    }
  }

  private async checkExpiringContracts(): Promise<void> {
    const now = new Date()
    const futureDate = new Date(now.getTime() + DEFAULT_ALERT_DAYS * ONE_DAY_MS)

    const expiring = await this.db
      .select({
        id: contracts.id,
        title: contracts.title,
        contractNumber: contracts.contractNumber,
        endDate: contracts.endDate,
        alertDaysBeforeExpiry: contracts.alertDaysBeforeExpiry,
      })
      .from(contracts)
      .where(
        and(
          eq(contracts.status, 'Ativo'),
          lte(contracts.endDate, futureDate),
          gte(contracts.endDate, now)
        )
      )

    if (expiring.length === 0) return

    const targetUserIds = await this.getUsersByPermission('view_contracts')
    if (targetUserIds.length === 0) return

    for (const contract of expiring) {
      const daysRemaining = Math.ceil((contract.endDate.getTime() - now.getTime()) / ONE_DAY_MS)
      const alertDays = contract.alertDaysBeforeExpiry ?? DEFAULT_ALERT_DAYS

      if (daysRemaining > alertDays) continue

      await this.createNotification.execute({
        type: 'contract_expiring',
        title: 'Contrato próximo do vencimento',
        message: `O contrato ${contract.contractNumber ?? contract.title} vence em ${daysRemaining} dia(s).`,
        entityType: 'contract',
        entityId: contract.id.toString(),
        metadata: { daysRemaining },
        deduplicationKey: `contract_expiring:${contract.id}`,
        targetUserIds,
      })
    }
  }

  private async checkExpiringVehicleDocs(): Promise<void> {
    const now = new Date()
    const futureDate = new Date(now.getTime() + DEFAULT_ALERT_DAYS * ONE_DAY_MS)

    const expiringVehicles = await this.db
      .select({
        id: vehicles.id,
        placa: vehicles.placa,
        dataVencimentoIpva: vehicles.dataVencimentoIpva,
        dataVencimentoAntt: vehicles.dataVencimentoAntt,
        dataVencimentoTacografo: vehicles.dataVencimentoTacografo,
      })
      .from(vehicles)
      .where(eq(vehicles.status, 'Ativo'))

    const targetUserIds = await this.getUsersByPermission('view_fleet')
    if (targetUserIds.length === 0) return

    for (const vehicle of expiringVehicles) {
      const docs = [
        { date: vehicle.dataVencimentoIpva, label: 'IPVA' },
        { date: vehicle.dataVencimentoAntt, label: 'ANTT' },
        { date: vehicle.dataVencimentoTacografo, label: 'Tacógrafo' },
      ]

      for (const doc of docs) {
        if (!doc.date) continue
        if (doc.date > futureDate || doc.date < now) continue

        const daysRemaining = Math.ceil((doc.date.getTime() - now.getTime()) / ONE_DAY_MS)

        await this.createNotification.execute({
          type: 'vehicle_docs_expiring',
          title: `Documento do veículo vencendo`,
          message: `${doc.label} do veículo ${vehicle.placa} vence em ${daysRemaining} dia(s).`,
          entityType: 'vehicle',
          entityId: vehicle.id.toString(),
          metadata: { daysRemaining, documentType: doc.label },
          deduplicationKey: `vehicle_docs:${vehicle.id}:${doc.label.toLowerCase()}`,
          targetUserIds,
        })
      }
    }
  }

  private async checkExpiringDriverCnh(): Promise<void> {
    const now = new Date()
    const futureDate = new Date(now.getTime() + DEFAULT_ALERT_DAYS * ONE_DAY_MS)

    const expiringDrivers = await this.db
      .select({
        id: drivers.id,
        nome: drivers.nome,
        vencimentoCnh: drivers.vencimentoCnh,
      })
      .from(drivers)
      .where(
        and(
          eq(drivers.status, 'Ativo'),
          lte(drivers.vencimentoCnh, futureDate),
          gte(drivers.vencimentoCnh, now)
        )
      )

    if (expiringDrivers.length === 0) return

    const targetUserIds = await this.getUsersByPermission('view_fleet')
    if (targetUserIds.length === 0) return

    for (const driver of expiringDrivers) {
      if (!driver.vencimentoCnh) continue

      const daysRemaining = Math.ceil((driver.vencimentoCnh.getTime() - now.getTime()) / ONE_DAY_MS)

      await this.createNotification.execute({
        type: 'driver_cnh_expiring',
        title: 'CNH próxima do vencimento',
        message: `A CNH do motorista ${driver.nome} vence em ${daysRemaining} dia(s).`,
        entityType: 'driver',
        entityId: driver.id.toString(),
        metadata: { daysRemaining },
        deduplicationKey: `driver_cnh:${driver.id}`,
        targetUserIds,
      })
    }
  }

  private async getUsersByPermission(permissionCode: string): Promise<string[]> {
    const result = await this.db
      .selectDistinct({ userId: userPermissionGroups.userId })
      .from(userPermissionGroups)
      .innerJoin(
        permissionGroupPermissions,
        eq(userPermissionGroups.permissionGroupId, permissionGroupPermissions.permissionGroupId)
      )
      .innerJoin(permissions, eq(permissionGroupPermissions.permissionId, permissions.id))
      .where(eq(permissions.code, permissionCode))

    return result.map((r) => r.userId)
  }
}
