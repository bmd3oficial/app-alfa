import { describe, expect, it } from 'bun:test'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createFleetDependencies } from '@/enterprise/fleet/infrastructure/fleet.factory'
import type { EventBus } from '@/shared/domain/events/event-bus'
import type { Database } from '@/shared/infra/database/connection'
import type { FileStorageService } from '@/shared/infra/services/file-storage.service'

function listFilesRecursively(rootDir: string): string[] {
  const entries = readdirSync(rootDir)
  const files: string[] = []

  for (const entry of entries) {
    const fullPath = join(rootDir, entry)
    const stat = statSync(fullPath)

    if (stat.isDirectory()) {
      files.push(...listFilesRecursively(fullPath))
      continue
    }

    files.push(fullPath)
  }

  return files
}

describe('Fleet boundary regression', () => {
  it('keeps /supplies routes only inside fleet controller', () => {
    const enterpriseRoot = join(process.cwd(), 'src', 'enterprise')
    const controllerFiles = listFilesRecursively(enterpriseRoot).filter((filePath) =>
      filePath.includes(join('presentation', 'http'))
    )

    const filesWithSuppliesGroup = controllerFiles.filter((filePath) => {
      const content = readFileSync(filePath, 'utf-8')
      return content.includes(".group('/supplies'") || content.includes('.group("/supplies"')
    })

    expect(filesWithSuppliesGroup).toHaveLength(1)
    expect(filesWithSuppliesGroup[0]).toContain(
      join('enterprise', 'fleet', 'presentation', 'http', 'fleet.controller.ts')
    )
  })
})

describe('Fleet wiring regression', () => {
  it('keeps english-first keys and legacy aliases pointing to the same use-case instances', () => {
    const db = {} as Database
    const eventBus = {} as EventBus
    const fileStorage = {} as FileStorageService

    const fleet = createFleetDependencies(db, eventBus, fileStorage)

    expect(fleet.useCases.getVehicleByPlate).toBeDefined()
    expect(fleet.useCases.getVehicleByPlaca).toBeDefined()
    expect(fleet.useCases.getVehicleByPlate).toBe(fleet.useCases.getVehicleByPlaca)

    expect(fleet.useCases.getDriverByCpf).toBeDefined()
    expect(fleet.useCases.getDriverByCPF).toBeDefined()
    expect(fleet.useCases.getDriverByCpf).toBe(fleet.useCases.getDriverByCPF)

    expect(fleet.useCases.getExpiringCnh).toBeDefined()
    expect(fleet.useCases.getExpiringCNH).toBeDefined()
    expect(fleet.useCases.getExpiringCnh).toBe(fleet.useCases.getExpiringCNH)
  })
})
