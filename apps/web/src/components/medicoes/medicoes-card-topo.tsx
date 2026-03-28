'use client'

import React, { useState, useEffect, useRef } from 'react'

import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Pencil, Search, FilterIcon, Download, Check, Trash2, Plus } from 'lucide-react'
import { motion } from 'framer-motion'
import EditarMedicaoModal from './editar-medicao-modal'
import AdicionarMedicaoModal from './adicionar-medicao-modal'
import { exportToCSV } from '@/lib/export-utils'
import { measurementService } from '@/lib/medicoes'
import { toast } from 'sonner'

interface CardTopoMedicoesProps {
  selected: boolean
  selectedUserData?: Record<string, unknown>
  onRefresh?: () => void
  onSearch?: (term: string) => void
  onDeleteSelected?: () => void
  onFilter?: (filters: FilterOptions) => void
  onSendToFinanceiro?: () => void
}

interface FilterOptions {
  clients: string[]
  drivers: string[]
  plates: string[]
  minWeight?: number
  maxWeight?: number
}

interface CustomCheckboxProps {
  id: string
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}

const CustomCheckbox: React.FC<CustomCheckboxProps> = ({ id, checked, onChange, label }) => {
  return (
    <div className="flex items-center gap-3 py-2 px-1 rounded-lg hover:bg-gray-50/80 transition-all duration-200 cursor-pointer group"
         onClick={() => onChange(!checked)}>
      <div className="relative">
        <input
          type="checkbox"
          id={id}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only"
        />
        <div className={`
          w-5 h-5 rounded border-2 transition-all duration-300 ease-in-out
          ${checked 
            ? 'bg-[#485B6B] border-[#485B6B] scale-105' 
            : 'bg-white border-gray-300 group-hover:border-[#485B6B] group-hover:bg-gray-50'
          }
          shadow-sm
        `}>
          <Check 
            className={`
              w-3 h-3 text-white absolute top-0.5 left-0.5 transition-all duration-300 ease-in-out
              ${checked ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}
            `}
          />
        </div>
      </div>
      <label 
        htmlFor={id}
        className="text-[#333333] text-sm font-medium font-['Poppins'] cursor-pointer transition-colors duration-200 group-hover:text-[#485B6B] select-none"
      >
        {label}
      </label>
    </div>
  )
}

export default function CardTopoMedicoes({ selected, selectedUserData, onRefresh, onSearch, onDeleteSelected, onFilter }: CardTopoMedicoesProps) {
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [selectedClients, setSelectedClients] = useState<string[]>([])
  const [selectedDrivers, setSelectedDrivers] = useState<string[]>([])
  const [selectedPlates, setSelectedPlates] = useState<string[]>([])
  const [minWeight, setMinWeight] = useState<string>('')
  const [maxWeight, setMaxWeight] = useState<string>('')
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const filterRef = useRef<HTMLDivElement>(null)
  
  // Filter data from API
  const [clients, setClients] = useState<string[]>([])
  const [drivers, setDrivers] = useState<string[]>([])
  const [plates, setPlates] = useState<string[]>([])
  const [filtersLoading, setFiltersLoading] = useState(false)


  const handleOpenEditModal = () => {
    if (selected && selectedUserData) {
      setIsEditModalOpen(true)
    }
  }

  const handleToggleFilter = () => {
    setIsFilterOpen(!isFilterOpen)
  }

  const handleDelete = () => {
    if (onDeleteSelected) {
      onDeleteSelected()
    }
  }

  const handleExport = async () => {
    try {
      if (selected && selectedUserData) {
        // Export selected item
        exportToCSV([selectedUserData], `medicao_${selectedUserData.id || 'selected'}`)
        toast.success('Medição exportada com sucesso!')
      } else {
        // Export all measurements
        const allMeasurements = await measurementService.getMeasurements({ limit: 1000 })
        if (allMeasurements.length > 0) {
          exportToCSV(allMeasurements as unknown as Record<string, unknown>[], `medicoes_${new Date().toISOString().split('T')[0]}`)
          toast.success(`${allMeasurements.length} medições exportadas com sucesso!`)
        } else {
          toast.warning('Nenhuma medição para exportar')
        }
      }
    } catch (error) {
      console.error('Erro ao exportar medições:', error)
      toast.error('Erro ao exportar medições')
    }
  }

  // Load filter data from API
  const loadFilterData = async () => {
    try {
      setFiltersLoading(true)
      const [clientsData, driversData, platesData] = await Promise.all([
        measurementService.getUniqueClients(),
        measurementService.getUniqueDrivers(),
        measurementService.getUniquePlates()
      ])
      setClients(clientsData)
      setDrivers(driversData)
      setPlates(platesData)
    } catch (error) {
      console.error('Erro ao carregar dados dos filtros:', error)
      toast.error('Erro ao carregar filtros')
    } finally {
      setFiltersLoading(false)
    }
  }

  const handleClientChange = (client: string, checked: boolean) => {
    const newClients = checked 
      ? [...selectedClients, client]
      : selectedClients.filter(c => c !== client)
    
    setSelectedClients(newClients)
    
    // Apply filters
    if (onFilter) {
      onFilter({
        clients: newClients,
        drivers: selectedDrivers,
        plates: selectedPlates,
        minWeight: minWeight ? parseFloat(minWeight) : undefined,
        maxWeight: maxWeight ? parseFloat(maxWeight) : undefined
      })
    }
  }

  const handleDriverChange = (driver: string, checked: boolean) => {
    const newDrivers = checked
      ? [...selectedDrivers, driver]
      : selectedDrivers.filter(d => d !== driver)
      
    setSelectedDrivers(newDrivers)
    
    // Apply filters
    if (onFilter) {
      onFilter({
        clients: selectedClients,
        drivers: newDrivers,
        plates: selectedPlates,
        minWeight: minWeight ? parseFloat(minWeight) : undefined,
        maxWeight: maxWeight ? parseFloat(maxWeight) : undefined
      })
    }
  }

  const handlePlateChange = (plate: string, checked: boolean) => {
    const newPlates = checked
      ? [...selectedPlates, plate]
      : selectedPlates.filter(p => p !== plate)
      
    setSelectedPlates(newPlates)
    
    // Apply filters
    if (onFilter) {
      onFilter({
        clients: selectedClients,
        drivers: selectedDrivers,
        plates: newPlates,
        minWeight: minWeight ? parseFloat(minWeight) : undefined,
        maxWeight: maxWeight ? parseFloat(maxWeight) : undefined
      })
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchTerm(value)
    
    // Debounce search
    if (onSearch) {
      const timeoutId = setTimeout(() => {
        onSearch(value)
      }, 300)
      
      return () => clearTimeout(timeoutId)
    }
  }

  const handleWeightFilterChange = () => {
    if (onFilter) {
      onFilter({
        clients: selectedClients,
        drivers: selectedDrivers,
        plates: selectedPlates,
        minWeight: minWeight ? parseFloat(minWeight) : undefined,
        maxWeight: maxWeight ? parseFloat(maxWeight) : undefined
      })
    }
  }

  // Load filter data when component mounts or when filter opens
  useEffect(() => {
    if (isFilterOpen && clients.length === 0) {
      loadFilterData()
    }
  }, [isFilterOpen, clients.length])

  // Close filter when clicking outside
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

  // Get total filter count
  const totalFilters = selectedClients.length + selectedDrivers.length + selectedPlates.length

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: -20 },
    visible: { opacity: 1, y: 0 },
  }

  return (
    <>
      <EditarMedicaoModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        medicaoData={selectedUserData as Record<string, unknown>}
        onSuccess={onRefresh}
      />
      <AdicionarMedicaoModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={onRefresh}
      />
      <motion.header
        className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 sm:gap-4 self-stretch p-3 sm:p-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={itemVariants} className="flex flex-1 justify-end w-full">
          <div className="w-full flex flex-col xl:flex-row items-start xl:items-center bg-white p-4 rounded-[16px] gap-4">
            <div className="flex items-center flex-wrap justify-start gap-1 sm:gap-2">
              <Button 
                variant="ghost" 
                className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer hover:color-red"
                
                onClick={() => setIsAddModalOpen(true)}
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-[#FF0000] group-hover:cursor-pointer" />
                <span className="font-normal text-xs sm:text-sm lg:text-base whitespace-nowrap">Adicionar medição</span>
              </Button>
              <Button
                variant="ghost"
                className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer hover:color-red"
                disabled={!selected}
                onClick={handleOpenEditModal}
              >
                <Pencil
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${
                    selected ? 'text-[#485B6B]' : 'text-[#A8A8A8]'
                  } group-hover:text-[#FF0000] group-hover:cursor-pointer`}
                />
                <span className="font-normal text-xs sm:text-sm lg:text-base whitespace-nowrap">Editar</span>
              </Button>
              <Button
                variant="ghost"
                className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-red-600 hover:font-bold hover:cursor-pointer"
                disabled={!selected}
                onClick={handleDelete}
              >
                <Trash2
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${
                    selected ? 'text-[#485B6B]' : 'text-[#A8A8A8]'
                  } group-hover:text-red-600 group-hover:cursor-pointer`}
                />
                <span className="font-normal text-xs sm:text-sm lg:text-base whitespace-nowrap">Excluir</span>
              </Button>
              <Button
                variant="ghost"
                className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer hover:color-red"
                onClick={handleExport}
              >
                <Download
                  className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-[#FF0000] group-hover:cursor-pointer"
                />
                <span className="font-normal text-xs sm:text-sm lg:text-base whitespace-nowrap">Exportar</span>
              </Button>
              <div className="relative" ref={filterRef}>
                <Button 
                  variant="ghost" 
                  className={`group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer transition-all duration-200 ${
                    isFilterOpen ? 'bg-red-50 text-[#FF0000]' : ''
                  } ${
                    totalFilters > 0 ? 'bg-blue-50 text-blue-600' : ''
                  }`}
                  onClick={handleToggleFilter}
                >
                  <FilterIcon className={`w-4 h-4 sm:w-5 sm:h-5 transition-all duration-300 ${
                    isFilterOpen ? 'text-[#FF0000]' : totalFilters > 0 ? 'text-blue-600' : 'text-[#485B6B]'
                  } group-hover:text-[#FF0000] group-hover:cursor-pointer`} />
                  <span className="font-normal text-xs sm:text-sm lg:text-base whitespace-nowrap">
                    {totalFilters > 0 ? `Filtros (${totalFilters})` : 'Filtros'}
                  </span>
                </Button>
                
                {/* Filter Dropdown */}
                <div className={`
                  absolute top-full left-0 mt-2 z-50 transition-all duration-300 ease-out origin-top
                  ${isFilterOpen 
                    ? 'opacity-100 scale-100 translate-y-0' 
                    : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
                  }
                `}>
                  <div className="flex flex-col bg-white rounded-2xl border border-gray-200 p-5 gap-4 w-64 shadow-xl">
                    {/* Header with clear all option */}
                    <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                      <span className="text-[#333333] text-sm font-semibold font-['Poppins']">
                        Filtros Avançados
                      </span>
                      {totalFilters > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedClients([])
                            setSelectedDrivers([])
                            setSelectedPlates([])
                            setMinWeight('')
                            setMaxWeight('')
                            if (onFilter) {
                              onFilter({ clients: [], drivers: [], plates: [], minWeight: undefined, maxWeight: undefined })
                            }
                          }}
                          className="text-xs text-red-500 hover:text-red-700 p-1"
                        >
                          Limpar tudo
                        </Button>
                      )}
                    </div>
                    
                    {filtersLoading ? (
                      <div className="flex justify-center items-center py-8">
                        <div className="text-sm text-gray-500">Carregando filtros...</div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {/* Clientes */}
                        <div className="flex flex-col gap-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[#333333] text-xs font-semibold font-['Poppins'] tracking-wide uppercase">
                              Clientes
                            </span>
                            {selectedClients.length > 0 && (
                              <span className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
                                {selectedClients.length} selecionados
                              </span>
                            )}
                          </div>
                          
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {clients.map((client) => (
                              <CustomCheckbox
                                key={client}
                                id={`client-${client}`}
                                checked={selectedClients.includes(client)}
                                onChange={(checked) => handleClientChange(client, checked)}
                                label={client}
                              />
                            ))}
                          </div>
                        </div>
                        
                        {/* Motoristas */}
                        <div className="flex flex-col gap-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[#333333] text-xs font-semibold font-['Poppins'] tracking-wide uppercase">
                              Motoristas
                            </span>
                            {selectedDrivers.length > 0 && (
                              <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full">
                                {selectedDrivers.length} selecionados
                              </span>
                            )}
                          </div>
                          
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {drivers.map((driver) => (
                              <CustomCheckbox
                                key={driver}
                                id={`driver-${driver}`}
                                checked={selectedDrivers.includes(driver)}
                                onChange={(checked) => handleDriverChange(driver, checked)}
                                label={driver}
                              />
                            ))}
                          </div>
                        </div>
                        
                        {/* Placas */}
                        <div className="flex flex-col gap-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[#333333] text-xs font-semibold font-['Poppins'] tracking-wide uppercase">
                              Placas
                            </span>
                            {selectedPlates.length > 0 && (
                              <span className="text-xs text-orange-600 bg-orange-100 px-2 py-1 rounded-full">
                                {selectedPlates.length} selecionadas
                              </span>
                            )}
                          </div>
                          
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {plates.map((plate) => (
                              <CustomCheckbox
                                key={plate}
                                id={`plate-${plate}`}
                                checked={selectedPlates.includes(plate)}
                                onChange={(checked) => handlePlateChange(plate, checked)}
                                label={plate}
                              />
                            ))}
                          </div>
                        </div>
                        
                        {/* Filtro por Peso Líquido */}
                        <div className="flex flex-col gap-2">
                          <span className="text-[#333333] text-xs font-semibold font-['Poppins'] tracking-wide uppercase">
                            Peso Líquido (Toneladas)
                          </span>
                          <div className="flex gap-2">
                            <div className="flex-1">
                              <label className="text-xs text-gray-600 mb-1 block">Mínimo</label>
                              <Input
                                type="number"
                                placeholder="0"
                                value={minWeight}
                                onChange={(e) => setMinWeight(e.target.value)}
                                onBlur={handleWeightFilterChange}
                                className="h-8 text-xs"
                                step="0.1"
                                min="0"
                              />
                            </div>
                            <div className="flex-1">
                              <label className="text-xs text-gray-600 mb-1 block">Máximo</label>
                              <Input
                                type="number"
                                placeholder="999"
                                value={maxWeight}
                                onChange={(e) => setMaxWeight(e.target.value)}
                                onBlur={handleWeightFilterChange}
                                className="h-8 text-xs"
                                step="0.1"
                                min="0"
                              />
                            </div>
                          </div>
                          {(minWeight || maxWeight) && (
                            <div className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded-full text-center">
                              {minWeight && maxWeight ? `${minWeight} - ${maxWeight} ton` : 
                               minWeight ? `≥ ${minWeight} ton` : 
                               `≤ ${maxWeight} ton`}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="relative flex-1 min-w-0 w-full">
              <Input
                type="search"
                placeholder="Pesquisar..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-10 text-[#5E5B5B] border-none"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-[#485B6B]" />
            </div>
          </div>
        </motion.div>
      </motion.header>
    </>
  )
} 