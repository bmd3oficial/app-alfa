import type { ClientId } from '@/shared/domain/value-objects/client-id'

export interface SystemConfig {
  id: string
  clientId: ClientId
  key: string
  value: string
  description: string | null
  isPublic: boolean
  createdAt: Date
  updatedAt: Date
  version: number
}

export interface CreateSystemConfigData {
  clientId: ClientId
  key: string
  value: string
  description?: string | null
  isPublic?: boolean
}

export interface UpdateSystemConfigData {
  value?: string
  description?: string | null
  isPublic?: boolean
}

export interface SystemConfigRepository {
  findByKey(key: string, clientId: ClientId): Promise<SystemConfig | null>
  findAll(clientId: ClientId): Promise<SystemConfig[]>
  findPublic(clientId: ClientId): Promise<SystemConfig[]>
  create(data: CreateSystemConfigData): Promise<SystemConfig>
  update(
    key: string,
    clientId: ClientId,
    data: UpdateSystemConfigData,
    version: number
  ): Promise<SystemConfig>
  delete(key: string, clientId: ClientId): Promise<void>
}
