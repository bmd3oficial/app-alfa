'use client'

import React, { useState, useRef, useLayoutEffect, useCallback, useEffect } from 'react'

import { CardContent } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Checkbox } from '../ui/checkbox'
import { Pencil, Search, FilterIcon, Plus, Download, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import NovaOcorrenciaModal from './nova-ocorrencia-modal'
import EditarOcorrenciaModal from './editar-ocorrencia-modal'
import { exportToPDF } from '@/lib/pdf-export'
import { incidentService } from '@/lib/ocorrencias'
import { toast } from 'sonner'

import { Incident } from '@/lib/ocorrencias'

interface CardTopoOcorrenciasProps {
  selected: boolean
  selectedOcorrenciaData?: Incident
  onRefresh?: () => void
  onSearch?: (term: string) => void
  onStatusFilter?: (status: string[]) => void // Nova prop para filtro de status
  statusFilter?: string[] // Estado atual do filtro
  onEdit: () => void
  isEditDisabled: boolean
  onDeleteSelected?: () => void
}

// Definindo os possíveis status das ocorrências
const STATUS_OPTIONS = [
  { value: 'Pendente', label: 'Pendente' },
  { value: 'Em andamento', label: 'Em Andamento' },
  { value: 'Concluída', label: 'Concluída' },
  { value: 'Não resolvida', label: 'Não resolvida' },
]

export default function CardTopoOcorrencias({
  selected,
  selectedOcorrenciaData,
  onRefresh,
  onSearch,
  onStatusFilter,
  statusFilter = [],
  onEdit,
  isEditDisabled,
  onDeleteSelected
}: CardTopoOcorrenciasProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const filterRef = useRef<HTMLDivElement>(null)

  const handleOpenAddModal = () => {
    setIsAddModalOpen(true)
  }

  const handleOpenEditModal = () => {
    if (selected && selectedOcorrenciaData) {
      setIsEditModalOpen(true)
    }
  }

  const handleDelete = async () => {
    if (!selected || !selectedOcorrenciaData?.id) {
      toast.error('Selecione uma ocorrência para excluir')
      return
    }

    if (window.confirm('Tem certeza que deseja excluir esta ocorrência? Esta ação não pode ser desfeita.')) {
      try {
        await incidentService.deleteIncident(Number(selectedOcorrenciaData.id))
        toast.success('Ocorrência excluída com sucesso!')
        onRefresh?.()
      } catch (error) {
        console.error('Erro ao excluir ocorrência:', error)
        toast.error('Erro ao excluir ocorrência')
      }
    }
  }

  const handleExport = async () => {
    try {
      const buildRows = (items: Incident[]) =>
        items.map((i) => ({
          tipo: i.incident_type === 'Outros' && i.custom_incident_type ? `${i.incident_type}: ${i.custom_incident_type}` : i.incident_type,
          motorista: i.driver,
          local: i.location,
          cidade: i.cidade || '',
          estado: i.estado || '',
          data: i.date ? new Date(i.date).toLocaleDateString('pt-BR') : '',
          hora: i.time || '',
          status: i.status,
          valor: typeof i.value === 'number' ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(i.value) : '',
          descricao: i.description || '',
        }))

      const columns = [
        { header: 'Tipo', key: 'tipo' },
        { header: 'Motorista', key: 'motorista' },
        { header: 'Local', key: 'local' },
        { header: 'Cidade', key: 'cidade' },
        { header: 'Estado', key: 'estado' },
        { header: 'Data', key: 'data' },
        { header: 'Hora', key: 'hora' },
        { header: 'Status', key: 'status' },
        { header: 'Valor', key: 'valor' },
        { header: 'Descrição', key: 'descricao' },
      ] as { header: string; key: string }[]

      if (selected && selectedOcorrenciaData) {
        exportToPDF({
          title: 'Ocorrência',
          columns,
          rows: buildRows([selectedOcorrenciaData]),
          filename: `ocorrencia_${selectedOcorrenciaData.id || 'selecionada'}.pdf`,
        })
        toast.success('Ocorrência exportada em PDF!')
      } else {
        const allIncidents = await incidentService.getIncidents({ limit: 1000 })
        if (allIncidents.length > 0) {
          exportToPDF({
            title: 'Ocorrências',
            columns,
            rows: buildRows(allIncidents),
            filename: `ocorrencias_${new Date().toISOString().split('T')[0]}.pdf`,
          })
          toast.success(`${allIncidents.length} ocorrências exportadas em PDF!`)
        } else {
          toast.warning('Nenhuma ocorrência para exportar')
        }
      }
    } catch (error) {
      console.error('Erro ao exportar ocorrências:', error)
      toast.error('Erro ao exportar ocorrências')
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    
    // Debounce search
    if (onSearch) {
      const timeoutId = setTimeout(() => {
        onSearch(value)
      }, 300)
      
      return () => clearTimeout(timeoutId)
    }
  }

  const handleToggleFilter = () => {
    setIsFilterOpen(!isFilterOpen)
  }

  // Nova função para lidar com mudanças no filtro de status
  const handleStatusChange = (statusValue: string, checked: boolean) => {
    if (!onStatusFilter) return

    console.log('Status filter changed:', { statusValue, checked, currentFilter: statusFilter })

    let newStatusFilter: string[]
    if (checked) {
      newStatusFilter = [...statusFilter, statusValue]
    } else {
      newStatusFilter = statusFilter.filter(s => s !== statusValue)
    }
    
    console.log('New status filter:', newStatusFilter)
    onStatusFilter(newStatusFilter)
  }

  // Função para limpar todos os filtros
  const handleClearFilters = () => {
    if (onStatusFilter) {
      onStatusFilter([])
    }
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setIsFilterOpen(false)
      }
    }

    if (isFilterOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isFilterOpen])

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: -20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
      },
    },
  }

  return (
    <>
      <motion.div
        className="mb-5"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <CardContent>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            
          

            {/* Right: Actions + Filter + Search */}
            <motion.div
              variants={containerVariants}
              className="w-full md:flex-1 flex flex-col xl:flex-row items-start xl:items-center bg-white p-4 rounded-[16px] gap-4"
            >
              <motion.div
                variants={itemVariants}
                className="flex items-center flex-wrap justify-start gap-1.5 sm:gap-2"
              >
                <Button
                  className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 bg-[#FD0544] text-white hover:bg-[#e8004c] hover:font-bold hover:cursor-pointer"
                  onClick={handleOpenAddModal}
                >
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  <span className="font-normal text-sm sm:text-base whitespace-nowrap">Nova Ocorrência</span>
                </Button>

                <Button
                  variant="ghost"
                  className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer"
                  onClick={onEdit}
                  disabled={isEditDisabled}
                >
                  <Pencil className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-[#FF0000]" />
                  <span className="font-normal text-sm sm:text-base">Editar</span>
                </Button>

                <Button
                  variant="ghost"
                  className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-red-600 hover:font-bold hover:cursor-pointer"
                  onClick={onDeleteSelected || handleDelete}
                  disabled={isEditDisabled}
                >
                  <Trash2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-red-600" />
                  <span className="font-normal text-sm sm:text-base">Excluir</span>
                </Button>

                <Button
                  variant="ghost"
                  className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer"
                  onClick={handleExport}
                >
                  <Download className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-[#FF0000]" />
                  <span className="font-normal text-sm sm:text-base">Exportar</span>
                </Button>

                <div className="relative" ref={filterRef}>
                  {/* <Button
                    variant="ghost"
                    className={`group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer transition-all duration-200 ${
                      isFilterOpen ? 'bg-gray-50' : ''
                    } ${statusFilter.length > 0 ? 'bg-blue-50 text-blue-600' : ''}`}
                    onClick={handleToggleFilter}
                  >
                    <FilterIcon
                      className={`w-4 h-4 sm:w-5 sm:h-5 transition-all duration-300 ${
                        isFilterOpen ? 'text-[#FF0000] rotate-180' : statusFilter.length > 0 ? 'text-blue-600' : 'text-[#485B6B]'
                      } group-hover:text-[#FF0000]`}
                    />
                    <span className="font-normal text-sm sm:text-base whitespace-nowrap">
                      Filtrar {statusFilter.length > 0 && `(${statusFilter.length})`}
                    </span>
                  </Button> */}
                  <div
                    className={`absolute top-full left-0 mt-2 z-50 transition-all duration-300 ease-out origin-top ${
                      isFilterOpen
                        ? 'opacity-100 scale-100 translate-y-0'
                        : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
                    }`}
                  >
                    <div className="flex flex-col bg-white rounded-2xl border border-gray-200 p-3 sm:p-4 gap-3 w-56 sm:w-64 shadow-lg">
                      <div className="flex items-center justify-between border-b border-gray-200 pb-2 mb-3 sm:mb-4">
                        <div className="text-sm font-semibold text-black">
                          Filtrar por Status
                        </div>
                        {statusFilter.length > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleClearFilters}
                            className="text-xs text-gray-500 hover:text-red-500 p-1 h-auto"
                          >
                            Limpar
                          </Button>
                        )}
                      </div>
                      <div className="space-y-3">
                        {STATUS_OPTIONS.map((option) => (
                          <div key={option.value} className="flex items-center space-x-2">
                            <Checkbox
                              id={`status-${option.value}`}
                              checked={statusFilter.includes(option.value)}
                              onCheckedChange={(checked) => 
                                handleStatusChange(option.value, checked as boolean)
                              }
                              className="data-[state=checked]:bg-[#FD0544] data-[state=checked]:border-[#FD0544]"
                            />
                            <label
                              htmlFor={`status-${option.value}`}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                            >
                              {option.label}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Barra de pesquisa para telas médias - ao lado do Filtrar */}
                <div className="relative hidden lg:block lg:flex-1 lg:max-w-xs">
                  <Input
                    type="search"
                    placeholder="Pesquisar..."
                    className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-55 text-[#5E5B5B] border-none"
                    onChange={e => onSearch?.(e.target.value)}
                  />
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-[#485B6B]" />
                </div>
              </motion.div>

              {/* Barra de pesquisa para telas menores - embaixo */}
              <motion.div variants={itemVariants} className="relative flex-1 min-w-0 w-full lg:hidden">
                <Input
                  type="search"
                  placeholder="Pesquisar..."
                  className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-10 text-[#5E5B5B] border-none"
                  onChange={e => onSearch?.(e.target.value)}
                />
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-[#485B6B]" />
              </motion.div>
            </motion.div>
          </div>
        </CardContent>
      </motion.div>

      {/* Add Modal */}
      <NovaOcorrenciaModal
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={onRefresh}
      />

      {/* Edit Modal */}
      <EditarOcorrenciaModal
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)}
        ocorrenciaData={selectedOcorrenciaData}
        onSuccess={onRefresh}
      />
    </>
  )
}

