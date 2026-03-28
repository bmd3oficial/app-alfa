'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMediaQuery } from '@/lib/hooks/use-media-query'
import {
  Drawer,
  DrawerContent,
} from '../ui/drawer'
import { Card, CardContent } from '../ui/card'
import { toast } from 'sonner'
import ParametrosTable from './parameters-table'
import ParametrosDetalhes from './parameter-details'
import { CostCenter, Category, PaymentMethod } from './parameters-table'
import { CardContent as CardContentComponent } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Funnel, Search } from 'lucide-react'
import { Switch } from '../ui/switch'
import api from '@/lib/api'

type ParameterItem = CostCenter | Category | PaymentMethod

export default function ConfiguracoesFinanceiras() {
  const [activeTab] = useState<'categorias'>('categorias') // Remove tab switching, just use categorias
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set())
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false)
  
  // Data states
  const [data, setData] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  
  // Filter states - por padrão mostra todos os registros
  const [showActive, setShowActive] = useState(true)
  const [showInactive, setShowInactive] = useState(true)
  const [isFilterOpen, setIsFilterOpen] = useState(false)

  const isDesktop = useMediaQuery('(min-width: 1024px)')

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      
      // Add common filters
      if (!showActive || !showInactive) {
        params.append('active_only', showActive.toString())
      }
      if (searchTerm) {
        params.append('search', searchTerm)
      }

      // Only load categorias data
      const response = await api.get(`/api/v1/financeiro/transaction-types?${params.toString()}`)
      const result = response.data?.data ?? response.data
      setData(result)
    } catch (error: unknown) {
      console.error('Error loading data:', error)
      toast.error('Erro ao carregar dados. Tente novamente.')
      setData([])
    } finally {
      setLoading(false)
    }
  }, [searchTerm, showActive, showInactive])

  // Load data when component mounts or dependencies change
  useEffect(() => {
    loadData()
  }, [loadData])

  // Remove tab change effect since we don't have tabs

  const handleCreateNew = () => {
    toast.success('Criar nova categoria - funcionalidade será implementada')
  }

  const handleEdit = () => {
    if (selectedIndex === null) return
    const selectedItem = data[selectedIndex]
    if (selectedItem) {
      toast.success(`Editar ${selectedItem.name} - funcionalidade será implementada`)
    }
  }

  const handleDeleteSelected = async () => {
    // Se não está em modo de seleção múltipla
    if (!isMultiSelectMode) {
      // Se tem um item selecionado, apaga apenas ele
      if (selectedIndex !== null) {
        const selectedItem = data[selectedIndex]
        if (selectedItem) {
          if (confirm('Tem certeza que deseja apagar esta categoria?')) {
            try {
              await api.delete(`/api/v1/financeiro/transaction-types/${selectedItem.id}`)
              toast.success('Categoria apagada com sucesso!')
              setSelectedIndex(null)
              loadData()
            } catch (error: unknown) {
              console.error('Erro ao apagar:', error)
              toast.error('Erro ao apagar. Tente novamente.')
            }
          }
          return
        }
      }
      
      // Se não tem item selecionado, ativa o modo de seleção múltipla
      setIsMultiSelectMode(true)
      setSelectedItems(new Set())
      return
    }

    // Se está em modo de seleção múltipla mas nenhum item selecionado
    if (selectedItems.size === 0) {
      toast.error('Selecione pelo menos um item para apagar.')
      return
    }

    const selectedCount = selectedItems.size
    
    if (confirm(`Tem certeza que deseja apagar ${selectedCount} ${selectedCount === 1 ? 'categoria' : 'categorias'}? Esta ação não pode ser desfeita.`)) {
      try {
        // Delete all selected items
        const deletePromises = Array.from(selectedItems).map(async (itemId) => {
          return api.delete(`/api/v1/financeiro/transaction-types/${itemId}`)
        })
        
        await Promise.all(deletePromises)
        
        // Reset selections
        setSelectedIndex(null)
        setSelectedItems(new Set())
        setIsMultiSelectMode(false)
        loadData()
        toast.success(`${selectedCount} ${selectedCount === 1 ? 'categoria' : 'categorias'} apagada${selectedCount === 1 ? '' : 's'} com sucesso!`)
      } catch (error: unknown) {
        console.error('Erro ao apagar em massa:', error)
        toast.error('Erro ao apagar em massa. Tente novamente.')
      }
    }
  }

  const handleItemSelect = (itemId: number) => {
    if (isMultiSelectMode) {
      setSelectedItems(prev => {
        const newSet = new Set(prev)
        if (newSet.has(itemId)) {
          newSet.delete(itemId)
        } else {
          newSet.add(itemId)
        }
        return newSet
      })
    } else {
      // Modo normal - seleciona apenas um item
      const currentIndex = data.findIndex(item => item.id === itemId)
      
      // Se clicar no mesmo item que já está selecionado, deseleciona
      if (selectedIndex === currentIndex) {
        setSelectedIndex(null)
      } else {
        setSelectedIndex(currentIndex)
      }
    }
  }

  const handleCancelMultiSelect = () => {
    setIsMultiSelectMode(false)
    setSelectedItems(new Set())
  }

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    setSelectedIndex(null) // Reset selection when search changes
  }
  
  const handleFilterChange = (newShowActive: boolean, newShowInactive: boolean) => {
    setShowActive(newShowActive)
    setShowInactive(newShowInactive)
    setSelectedIndex(null) // Reset selection when filters change
  }

  const handleToggleFilter = () => {
    setIsFilterOpen(!isFilterOpen)
  }

  const handleShowActiveChange = (checked: boolean) => {
    setShowActive(checked)
    setSelectedIndex(null) // Reset selection when filters change
  }
  
  const handleShowInactiveChange = (checked: boolean) => {
    setShowInactive(checked)
    setSelectedIndex(null) // Reset selection when filters change
  }

  const selectedData = selectedIndex !== null ? data[selectedIndex] : null

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  }

  return (
    <>
      {/* Page Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Categorias Financeiras</h2>
        <p className="text-gray-300 text-sm mt-1">Gerencie categorias de receitas e despesas</p>
      </div>
      
      {/* Top Card - EXACTLY LIKE CLIENTS */}
      <motion.div
        className="mb-5"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <CardContentComponent>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Actions and Search - EXACTLY LIKE CLIENTS */}
            <motion.div
              variants={containerVariants}
              className="w-full flex flex-col xl:flex-row items-start xl:items-center bg-white p-4 rounded-[16px] gap-4"
            >
              <motion.div variants={itemVariants} className="flex items-center flex-wrap justify-start gap-2">
                <Button 
                  onClick={handleCreateNew}
                  className="bg-[#FD0544] hover:bg-[#E0043A] text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2"
                >
                  <span className="text-lg">+</span>
                  <span>Adicionar</span>
                </Button>
                <Button
                  variant="ghost"
                  className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center"
                  onClick={handleEdit}
                  disabled={selectedIndex === null}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span className="font-normal text-sm">Editar</span>
                </Button>
                {isMultiSelectMode ? (
                  <>
                    <Button
                      variant="ghost"
                      className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center"
                      onClick={handleDeleteSelected}
                      disabled={selectedItems.size === 0}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      <span className="font-normal text-sm">Deletar ({selectedItems.size})</span>
                    </Button>
                    <Button
                      variant="ghost"
                      className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center"
                      onClick={handleCancelMultiSelect}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      <span className="font-normal text-sm">Cancelar</span>
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center"
                    onClick={handleDeleteSelected}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span className="font-normal text-sm">Deletar</span>
                  </Button>
                )}
                <Button variant="ghost" className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center" disabled>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="font-normal text-sm">Exportar</span>
                </Button>
                <div className="relative">
                  <Button
                    variant="ghost"
                    className={`group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center transition-all duration-200 ${isFilterOpen ? 'bg-gray-50' : ''}`}
                    onClick={handleToggleFilter}
                  >
                    <Funnel className={`w-4 h-4 transition-all duration-300 ${isFilterOpen ? 'rotate-180' : ''}`} />
                    <span className="font-normal text-sm whitespace-nowrap">Filtrar</span>
                  </Button>

                  {/* Filter Dropdown */}
                  <div className={`absolute top-full left-0 mt-2 z-50 transition-all duration-300 ease-out origin-top ${isFilterOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'}`}>
                    <div className="flex flex-col bg-white rounded-2xl border border-gray-200 p-4 gap-3 w-64 shadow-lg">
                      <div className="text-sm flex font-semibold text-black border-b border-gray-200 pb-2 mb-4">
                        <span className='flex'>Filtrar</span>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={showActive}
                            onCheckedChange={handleShowActiveChange}
                          />
                          <label className="text-sm font-poppins text-gray-900">Exibir apenas ativos</label>
                        </div>

                        <div className="flex items-center gap-3">
                          <Switch
                            checked={showInactive}
                            onCheckedChange={handleShowInactiveChange}
                          />
                          <label className="text-sm font-poppins text-gray-900">Exibir apenas inativos</label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
              <motion.div variants={itemVariants} className="h-px w-full bg-[#E8ECEF] xl:h-6 xl:w-px"></motion.div>
              <motion.div variants={itemVariants} className="relative w-full flex-1">
                <Input
                  type="search"
                  placeholder="Pesquisar nome, código..."
                  className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-10 text-[#5E5B5B] border-none"
                  onChange={(e) => handleSearch(e.target.value)}
                />
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#485B6B]" />
              </motion.div>
            </motion.div>
          </div>
        </CardContentComponent>
      </motion.div>

      {/* Container principal - SINGLE CARD EXACTLY LIKE CLIENTS */}
      <motion.div
        className="bg-white rounded-[16px] p-6 space-y-4 h-full flex flex-col"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key="categorias"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full"
          >
            <div className={selectedData && isDesktop ? "lg:col-span-3 h-full flex flex-col" : "lg:col-span-5 h-full flex flex-col"}>
              <ParametrosTable
                activeTab={activeTab}
                data={data}
                loading={loading}
                selectedIndex={selectedIndex}
                onRowClick={handleItemSelect}
                isMultiSelectMode={isMultiSelectMode}
                selectedItems={selectedItems}
              />
            </div>
            {isDesktop && selectedData && (
              <div className="lg:col-span-2 h-full flex flex-col">
                <Card className="w-full h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-y-auto flex flex-col scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
                  <CardContent className="flex-1">
                    <ParametrosDetalhes
                      key={selectedData.id}
                      activeTab={activeTab}
                      selectedItem={selectedData}
                      onEdit={handleEdit}
                      onClose={() => setSelectedIndex(null)}
                    />
                  </CardContent>
                </Card>
              </div>
            )}
            {!isDesktop && (
              <Drawer
                open={selectedIndex !== null}
                onOpenChange={(open) => {
                  if (!open) setSelectedIndex(null)
                }}
              >
                <DrawerContent>
                  {selectedData && (
                    <div className="p-4 overflow-y-auto flex-1 animate-in fade-in duration-300 scrollbar-hide">
                      <ParametrosDetalhes
                        key={selectedData.id}
                        activeTab={activeTab}
                        selectedItem={selectedData}
                        onEdit={handleEdit}
                        onClose={() => setSelectedIndex(null)}
                      />
                    </div>
                  )}
                </DrawerContent>
              </Drawer>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </>
  )
}