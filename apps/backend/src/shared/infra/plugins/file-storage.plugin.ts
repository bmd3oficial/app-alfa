import { Elysia } from 'elysia'
import type { FileStoragePort } from '@/shared/domain/ports/file-storage.port'
import { createFileStorage } from '../services/file-storage.factory'

let globalFileStorage: FileStoragePort | null = null

/**
 * Get the global file storage service instance.
 * Creates one if it doesn't exist.
 */
export function getGlobalFileStorage(): FileStoragePort {
  if (!globalFileStorage) {
    globalFileStorage = createFileStorage()
  }
  return globalFileStorage
}

/**
 * Set the global file storage service instance.
 * Useful for testing or custom configuration.
 */
export function setGlobalFileStorage(service: FileStoragePort): void {
  globalFileStorage = service
}

/**
 * Elysia plugin that provides file storage service to request context.
 */
export const fileStoragePlugin = new Elysia({ name: 'file-storage-plugin' }).derive(
  { as: 'global' },
  () => ({
    fileStorage: getGlobalFileStorage(),
  })
)
