import api from '@/lib/api'
import { unwrapResponse } from "./api-helpers";

export interface LogEntry {
  id: number
  action: string
  module: string
  description?: string
  user_name: string
  created_at: string
}

export interface LogFilter {
  search?: string
  module?: string
  action?: string
  user_id?: number
  start_date?: string
  end_date?: string
  limit?: number
  offset?: number
}

export interface LogCount {
  total: number
}

export interface LogModules {
  modules: string[]
}

export interface LogActions {
  actions: string[]
}

class LogService {
  async getLogs(filters: LogFilter = {}): Promise<LogEntry[]> {
    try {
      const params = new URLSearchParams()

      if (filters.search) params.append('search', filters.search)
      if (filters.module) params.append('module', filters.module)
      if (filters.action) params.append('action', filters.action)
      if (filters.user_id) params.append('user_id', filters.user_id.toString())
      if (filters.start_date) params.append('start_date', filters.start_date)
      if (filters.end_date) params.append('end_date', filters.end_date)
      if (filters.limit) params.append('limit', filters.limit.toString())
      if (filters.offset) params.append('offset', filters.offset.toString())

      const response = await api.get(`/api/v1/system/logs?${params.toString()}`)
      return unwrapResponse<LogEntry[]>(response.data)
    } catch (error) {
      console.error('Erro ao buscar logs:', error)
      throw new Error('Falha ao carregar logs do sistema')
    }
  }

  async getLogsCount(filters: LogFilter = {}): Promise<LogCount> {
    try {
      const params = new URLSearchParams()

      if (filters.search) params.append('search', filters.search)
      if (filters.module) params.append('module', filters.module)
      if (filters.action) params.append('action', filters.action)
      if (filters.user_id) params.append('user_id', filters.user_id.toString())
      if (filters.start_date) params.append('start_date', filters.start_date)
      if (filters.end_date) params.append('end_date', filters.end_date)

      const response = await api.get(`/api/v1/system/logs/count?${params.toString()}`)
      return unwrapResponse<LogCount>(response.data)
    } catch (error) {
      console.error('Erro ao contar logs:', error)
      throw new Error('Falha ao contar logs do sistema')
    }
  }

  async getModules(): Promise<LogModules> {
    try {
      const response = await api.get('/api/v1/system/logs/modules')
      return unwrapResponse<LogModules>(response.data)
    } catch (error) {
      console.error('Erro ao buscar modulos:', error)
      throw new Error('Falha ao carregar modulos')
    }
  }

  async getActions(): Promise<LogActions> {
    try {
      const response = await api.get('/api/v1/system/logs/actions')
      return unwrapResponse<LogActions>(response.data)
    } catch (error) {
      console.error('Erro ao buscar acoes:', error)
      throw new Error('Falha ao carregar acoes')
    }
  }

  async deleteLog(logId: number): Promise<void> {
    try {
      await api.delete(`/api/v1/system/logs/${logId}`)
    } catch (error) {
      console.error('Erro ao deletar log:', error)
      throw new Error('Falha ao deletar log')
    }
  }

  async cleanupLogs(daysToKeep: number = 90): Promise<{ message: string }> {
    try {
      const response = await api.delete(`/api/v1/system/logs/cleanup?days_to_keep=${daysToKeep}`)
      return unwrapResponse<{ message: string }>(response.data)
    } catch (error) {
      console.error('Erro ao limpar logs:', error)
      throw new Error('Falha ao limpar logs antigos')
    }
  }
}

export const logService = new LogService()
