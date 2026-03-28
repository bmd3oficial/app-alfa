'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Calendar, Search, Download, Filter } from 'lucide-react'
import { toast } from 'sonner'
import { logService, type LogEntry, type LogFilter } from '@/lib/logs'


export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [selectedModule, setSelectedModule] = useState('todos')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(20)
  const [totalLogs, setTotalLogs] = useState(0)
  const [modules, setModules] = useState<string[]>([])

  // Carregar logs do backend
  const loadLogs = useCallback(async () => {
    setLoading(true)
    try {
      const filters: LogFilter = {
        search: searchTerm || undefined,
        module: selectedModule !== 'todos' ? selectedModule : undefined,
        limit: itemsPerPage,
        offset: (currentPage - 1) * itemsPerPage
      }

      const [logsData, countData] = await Promise.all([
        logService.getLogs(filters),
        logService.getLogsCount(filters)
      ])

      setLogs(logsData)
      setTotalLogs(countData.total)
      setError(null)
    } catch (error) {
      console.error('Erro ao carregar logs:', error)
      setError('Erro ao carregar logs do sistema')
      toast.error('Falha ao carregar logs')
    } finally {
      setLoading(false)
    }
  }, [searchTerm, selectedModule, currentPage, itemsPerPage])

  // Carregar módulos disponíveis
  const loadModules = useCallback(async () => {
    try {
      const modulesData = await logService.getModules()
      setModules(modulesData.modules)
    } catch (error) {
      console.error('Erro ao carregar módulos:', error)
    }
  }, [])

  // Carregar dados iniciais
  useEffect(() => {
    loadLogs()
    loadModules()
  }, [loadLogs, loadModules])

  // Recarregar quando filtros mudarem
  useEffect(() => {
    setCurrentPage(1)
    loadLogs()
  }, [searchTerm, selectedModule])

  // Calcular paginação
  const totalPages = Math.ceil(totalLogs / itemsPerPage)

  const handleExport = async () => {
    try {
      // Buscar todos os logs para exportação
      const allLogs = await logService.getLogs({ limit: 1000 })
      
      const csvContent = [
        'Data e Hora,Usuário,Ação,Módulo,Descrição',
        ...allLogs.map(log => 
          `"${new Date(log.created_at).toLocaleString('pt-BR')}","${log.user_name}","${log.action}","${log.module}","${log.description || ''}"`
        )
      ].join('\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `logs_${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      toast.success('Logs exportados com sucesso')
    } catch (error) {
      console.error('Erro ao exportar logs:', error)
      toast.error('Erro ao exportar logs')
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.12 } },
  }
  
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  }

  return (
    <div className="flex-1 p-4 sm:p-6 md:p-8 flex flex-col gap-4 font-poppins min-h-screen bg-[#1E252B]">
      {/* Header */}
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-white">Logs</h2>
          <p className="text-gray-300 text-sm mt-1">Visualize atividades e eventos do sistema</p>
        </div>
      </div>

      {/* Controls */}
      <motion.div
        className="w-full flex flex-col xl:flex-row items-start xl:items-center bg-white p-4 rounded-[16px] gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Action Buttons */}
        <div className="flex items-center flex-wrap justify-start gap-2">
          <button
            onClick={handleExport}
            className="bg-[#FD0544] hover:bg-[#E0043A] text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm"
          >
            <Download className="w-4 h-4" />
            <span>Exportar</span>
          </button>
        </div>
        
        <div className="h-px w-full bg-[#E8ECEF] xl:h-6 xl:w-px"></div>
        
        {/* Date and Module Filters */}
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          <div className="flex items-center gap-2 bg-[#E8ECEF] rounded-[10px] px-3 py-2 flex-1">
            <Calendar className="w-4 h-4 text-[#485B6B]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent border-none outline-none text-sm flex-1 text-[#5E5B5B]"
            />
          </div>

          <select
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
            className="flex-1 px-3 py-2 bg-[#E8ECEF] border-none rounded-[10px] text-sm text-[#5E5B5B] focus:outline-none focus:ring-2 focus:ring-[#FD0544] focus:border-transparent appearance-none"
          >
            <option value="todos">Todos os módulos</option>
            {modules.map((module) => (
              <option key={module} value={module}>{module}</option>
            ))}
          </select>
        </div>
        
        <div className="h-px w-full bg-[#E8ECEF] xl:h-6 xl:w-px"></div>
        
        {/* Search */}
        <div className="relative w-full flex-1">
          <input
            type="text"
            placeholder="Digite sua busca"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-10 text-[#5E5B5B] border-none text-sm"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#485B6B]" />
        </div>
      </motion.div>

      {/* Table */}
      <motion.div
        className="bg-white rounded-[16px] p-6 space-y-4 h-full flex flex-col"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500">Carregando logs...</div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-64 text-red-500">
            {error}
          </div>
        ) : (
          <div className="rounded-2xl border-none bg-white shadow-none h-full">
            <div className="p-2">
              {/* Mobile view - Card layout */}
              <div className="block lg:hidden">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 border-b border-gray-200 transition-all duration-200 hover:bg-gray-50"
                  >
                    <div className="space-y-3">
                      {/* Header with user and action */}
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-medium text-sm text-gray-800">
                            {log.user_name}
                          </h3>
                          <p className="text-xs text-gray-600 mt-1">
                            {new Date(log.created_at).toLocaleString('pt-BR')}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-blue-600 font-medium bg-blue-50 px-2 py-1 rounded">
                            {log.module}
                          </span>
                        </div>
                      </div>

                      {/* Log info */}
                      <div className="text-xs text-gray-600">
                        <div>
                          <span className="font-medium">Ação:</span>
                          <p className="text-blue-600">{log.action}</p>
                        </div>
                        {log.description && (
                          <div className="mt-2">
                            <span className="font-medium">Descrição:</span>
                            <p>{log.description}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop view - Table layout */}
              <div className="hidden lg:block overflow-x-auto">
                <div className="min-w-full">
                  {/* Table Header */}
                  <div className="rounded-t-lg bg-gray-100 px-6 py-4 border-b border-gray-200">
                    <div className="grid grid-cols-4 gap-4 text-sm font-semibold text-gray-600">
                      <span className="text-center">Data e Hora</span>
                      <span className="text-center">Usuário</span>
                      <span className="text-center">Evento</span>
                      <span className="text-center">Módulo</span>
                    </div>
                  </div>

                  {/* Table Body */}
                  <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                    {logs.length > 0 ? (
                      logs.map((log) => (
                        <div 
                          key={log.id} 
                          className="grid grid-cols-4 gap-4 px-6 py-4 text-sm hover:bg-gray-50 transition-colors duration-200 ease-in-out"
                        >
                          <span className="text-center text-gray-600 font-medium">
                            {new Date(log.created_at).toLocaleString('pt-BR')}
                          </span>
                          <span className="text-center text-gray-900 font-medium">
                            {log.user_name}
                          </span>
                          <span className="text-center text-blue-600 font-medium">
                            {log.action}
                          </span>
                          <span className="text-center">
                            <span className="text-xs text-blue-600 font-medium bg-blue-50 px-2 py-1 rounded">
                              {log.module}
                            </span>
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="flex items-center justify-center py-12 text-gray-500">
                        Nenhum log encontrado
                      </div>
                    )}
                  </div>

                  {/* Pagination */}
                  <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 rounded-b-lg">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                      <div className="text-sm text-gray-600">
                        Mostrando {((currentPage - 1) * itemsPerPage) + 1} a {Math.min(currentPage * itemsPerPage, totalLogs)} de um total de {totalLogs}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          &lt;
                        </button>
                        
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          const page = i + 1
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-2 text-sm border rounded-lg ${
                                currentPage === page
                                  ? 'bg-[#FD0544] text-white border-[#FD0544]'
                                  : 'border-gray-300 hover:bg-gray-50'
                              }`}
                            >
                              {page}
                            </button>
                          )
                        })}
                        
                        <button
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          &gt;
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
} 