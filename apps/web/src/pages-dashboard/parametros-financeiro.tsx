'use client'

import CardTopo from '@/components/operations/card-topo'
import ParameterDetails from '@/components/financeiro/parameter-details'
import { useMediaQuery } from '@/lib/hooks/use-media-query'
import {
  Drawer,
  DrawerContent,
} from '@/components/ui/drawer'
import { Card, CardContent } from '@/components/ui/card'
import ParametersTable from '@/components/financeiro/parameters-table'
import { motion, AnimatePresence } from 'framer-motion'
import NewParameterPopup from '@/components/financeiro/new-parameter-popup'
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { parametersService, CostCenter, Category, PaymentMethod } from '@/lib/parametros'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { exportToPDF } from "@/lib/pdf-export";


export interface BankAccount {
  id: number
  bank_name: string
  bank_image?: string
  account_number: string
  agency: string
  account_type: string
  description?: string
  is_active: boolean
  created_at: string
}

type ParameterItem = CostCenter | Category | PaymentMethod | BankAccount

export default function ParametrosFinanceiroPage() {
  const [activeTab, setActiveTab] = useState<'centros-custo' | 'categorias' | 'metodos-pagamento' | 'contas-bancarias'>('centros-custo')
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set())
  const [showPopup, setShowPopup] = useState(false)
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false)
  const [editingItem, setEditingItem] = useState<ParameterItem | null>(null)
  
  // Data states
  const [costCenters, setCostCenters] = useState<CostCenter[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  
  // Filter states
  const [showActive, setShowActive] = useState(true)
  const [showInactive, setShowInactive] = useState(true)

  const isDesktop = useMediaQuery('(min-width: 1024px)')

  // Get current data based on active tab
  const getCurrentData = (): ParameterItem[] => {
    switch (activeTab) {
      case 'centros-custo': return costCenters
      case 'categorias': return categories
      case 'metodos-pagamento': return paymentMethods
      case 'contas-bancarias': return bankAccounts
      default: return []
    }
  }

  const currentData = getCurrentData()
  const selectedData = selectedIndex !== null ? currentData[selectedIndex] : null

  // Filtrar dados baseado nos filtros ativos  
  const filteredData = useMemo(() => {
    let filtered = [...currentData]
    
    // Aplicar filtro de busca se existir
    if (searchTerm) {
      filtered = filtered.filter(item => {
        const searchLower = searchTerm.toLowerCase()
        
        // Common fields
        const nameMatch = item.name?.toLowerCase().includes(searchLower)
        const descriptionMatch = item.description?.toLowerCase().includes(searchLower)
        const codeMatch = 'code' in item && item.code?.toLowerCase().includes(searchLower)
        
        // Bank account specific fields
        const bankNameMatch = 'bank_name' in item && item.bank_name?.toLowerCase().includes(searchLower)
        const accountNumberMatch = 'account_number' in item && item.account_number?.toLowerCase().includes(searchLower)
        const agencyMatch = 'agency' in item && item.agency?.toLowerCase().includes(searchLower)
        
        return nameMatch || descriptionMatch || codeMatch || bankNameMatch || accountNumberMatch || agencyMatch
      })
    }
    
    return filtered
  }, [currentData, searchTerm])

  // Calcular paginação baseada nos dados filtrados
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return filteredData.slice(startIndex, endIndex)
  }, [filteredData, currentPage, itemsPerPage])

  const totalFilteredItems = filteredData.length
  const totalPages = Math.ceil(totalFilteredItems / itemsPerPage)

  // Load data based on active tab
  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      // Determine status filter based on switches
      let statusFilter: boolean | undefined = undefined
      if (showActive && !showInactive) {
        statusFilter = true
      } else if (!showActive && showInactive) {
        statusFilter = false
      }
      
      const filters = {
        search: searchTerm || undefined,
        is_active: statusFilter,
        limit: 100
      }

      switch (activeTab) {
        case 'centros-custo':
          const costCenterData = await parametersService.costCenters.getCostCenters(filters)
          setCostCenters(costCenterData)
          break
        case 'categorias':
          const categoryData = await parametersService.categories.getCategories(filters)
          setCategories(categoryData)
          break
        case 'metodos-pagamento':
          const paymentMethodData = await parametersService.paymentMethods.getPaymentMethods(filters)
          setPaymentMethods(paymentMethodData)
          break
        case 'contas-bancarias':
          const bankAccountData = await parametersService.bankAccounts.getBankAccounts(filters)
          setBankAccounts(bankAccountData)
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
      toast.error('Erro ao carregar dados')
    } finally {
      setLoading(false)
    }
  }, [activeTab, searchTerm, showActive, showInactive])

  // Load data when dependencies change
  useEffect(() => {
    loadData()
    setSelectedIndex(null) // Reset selection when tab changes
    setCurrentPage(1) // Reset to first page when tab changes
  }, [loadData])

  // Reset page when search changes
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1)
    }
  }, [searchTerm])

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
      // Limpar seleção ao trocar de página já que o item pode não estar na nova página
      setSelectedIndex(null)
    }
  }

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }

  const getPageNumbers = () => {
    const pages = []
    const maxPagesToShow = 5
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2))
    let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1)

    if (endPage - startPage + 1 < maxPagesToShow) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1)
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i)
    }

    return pages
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
      // Buscar o índice no currentData (dados completos) ao invés de paginatedData
      const currentIndex = currentData.findIndex(item => item.id === itemId)
      if (selectedIndex === currentIndex) {
        setSelectedIndex(null)
      } else {
        setSelectedIndex(currentIndex)
      }
    }
  }

  const handleTabChange = (tab: 'centros-custo' | 'categorias' | 'metodos-pagamento' | 'contas-bancarias') => {
    setActiveTab(tab)
    setSelectedIndex(null)
    setSelectedItems(new Set())
    setIsMultiSelectMode(false)
  }

  const handleCreateNew = () => {
    setEditingItem(null)
    setShowPopup(true)
  }

  const handleEdit = () => {
    if (selectedIndex === null) return
    if (selectedData) {
      setEditingItem(selectedData)
      setShowPopup(true)
    }
  }

  const handleDelete = async (item: ParameterItem) => {
    const itemName = item.bank_name || item.name
    const itemType = activeTab === 'centros-custo' ? 'centro de custo' : 
                     activeTab === 'categorias' ? 'categoria' : 
                     activeTab === 'metodos-pagamento' ? 'método de pagamento' :
                     'conta bancária'

    if (!confirm(`Tem certeza que deseja excluir o ${itemType} "${itemName}"?`)) {
      return
    }

    try {
      switch (activeTab) {
        case 'centros-custo':
          await parametersService.costCenters.deleteCostCenter(item.id)
          break
        case 'categorias':
          await parametersService.categories.deleteCategory(item.id)
          break
        case 'metodos-pagamento':
          await parametersService.paymentMethods.deletePaymentMethod(item.id)
          break
        case 'contas-bancarias':
          await parametersService.bankAccounts.deleteBankAccount(item.id)
      }
      
      toast.success(`${itemType.charAt(0).toUpperCase() + itemType.slice(1)} excluído com sucesso!`)
      loadData()
      setSelectedIndex(null)
    } catch (error) {
      console.error('Erro ao excluir:', error)
      toast.error(`Erro ao excluir ${itemType}`)
    }
  }

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    setSelectedIndex(null)
    setCurrentPage(1) // Reset to first page when searching
  }

  const handleFilterChange = (newShowActive: boolean, newShowInactive: boolean) => {
    setShowActive(newShowActive)
    setShowInactive(newShowInactive)
    setSelectedIndex(null)
    setCurrentPage(1) // Reset to first page when changing filters
  }

  const handleDeleteSelected = async () => {
    if (!isMultiSelectMode && selectedIndex !== null) {
      // Delete single item
      const selectedItem = currentData[selectedIndex]
      if (selectedItem) {
        await handleDelete(selectedItem)
        return
      }
    }

    if (!isMultiSelectMode) {
      setIsMultiSelectMode(true)
      setSelectedItems(new Set())
      return
    }

    if (selectedItems.size === 0) {
      toast.error('Selecione pelo menos um item para apagar.')
      return
    }

    const itemType = activeTab === 'centros-custo' ? 'centros de custo' : 
                     activeTab === 'categorias' ? 'categorias' : 
                     activeTab === 'metodos-pagamento' ? 'métodos de pagamento' :
                     'contas bancárias'

    if (!confirm(`Tem certeza que deseja excluir ${selectedItems.size} ${itemType}?`)) {
      return
    }

    try {
      const promises = Array.from(selectedItems).map(id => {
        switch (activeTab) {
          case 'centros-custo':
            return parametersService.costCenters.deleteCostCenter(id)
          case 'categorias':
            return parametersService.categories.deleteCategory(id)
          case 'metodos-pagamento':
            return parametersService.paymentMethods.deletePaymentMethod(id)
          case 'contas-bancarias':
            // Mock delete for bank accounts - replace with actual service call
            return Promise.resolve()
          default:
            return Promise.resolve()
        }
      })

      await Promise.all(promises)
      
      toast.success(`${selectedItems.size} ${itemType} excluídos com sucesso!`)
      setSelectedItems(new Set())
      setIsMultiSelectMode(false)
      setSelectedIndex(null)
      loadData()
    } catch (error) {
      console.error('Erro ao excluir itens:', error)
      toast.error('Erro ao excluir itens selecionados')
    }
  }

  const handleCancelMultiSelect = () => {
    setIsMultiSelectMode(false)
    setSelectedItems(new Set())
  }

  const handleExport = () => {
    const titleMap: Record<typeof activeTab, string> = {
      'centros-custo': 'Centros de Custo',
      'categorias': 'Categorias',
      'metodos-pagamento': 'Métodos de Pagamento',
      'contas-bancarias': 'Contas Bancárias',
    } as const;

    const data = filteredData;
    let columns: { header: string; key: string }[] = []
    let rows: Array<Record<string, unknown>> = []

    switch (activeTab) {
      case 'centros-custo':
        columns = [
          { header: 'Código', key: 'code' },
          { header: 'Nome', key: 'name' },
          { header: 'Descrição', key: 'description' },
          { header: 'Ativo', key: 'is_active' },
          { header: 'Criado em', key: 'created_at' },
        ]
        rows = (data as CostCenter[]).map((c) => ({
          code: c.code,
          name: c.name,
          description: c.description || '',
          is_active: c.is_active ? 'Sim' : 'Não',
          created_at: new Date(c.created_at).toLocaleDateString('pt-BR'),
        }))
        break
      case 'categorias':
        columns = [
          { header: 'Nome', key: 'name' },
          { header: 'Descrição', key: 'description' },
          { header: 'Ativo', key: 'is_active' },
          { header: 'Criado em', key: 'created_at' },
        ]
        rows = (data as Category[]).map((c) => ({
          name: c.name,
          description: c.description || '',
          is_active: c.is_active ? 'Sim' : 'Não',
          created_at: new Date(c.created_at).toLocaleDateString('pt-BR'),
        }))
        break
      case 'metodos-pagamento':
        columns = [
          { header: 'Nome', key: 'name' },
          { header: 'Descrição', key: 'description' },
          { header: 'Ativo', key: 'is_active' },
          { header: 'Criado em', key: 'created_at' },
        ]
        rows = (data as PaymentMethod[]).map((m) => ({
          name: m.name,
          description: m.description || '',
          is_active: m.is_active ? 'Sim' : 'Não',
          created_at: new Date(m.created_at).toLocaleDateString('pt-BR'),
        }))
        break
      case 'contas-bancarias':
        columns = [
          { header: 'Banco', key: 'bank_name' },
          { header: 'Agência', key: 'agency' },
          { header: 'Conta', key: 'account_number' },
          { header: 'Tipo', key: 'account_type' },
          { header: 'Descrição', key: 'description' },
          { header: 'Ativo', key: 'is_active' },
          { header: 'Criado em', key: 'created_at' },
        ]
        rows = (data as BankAccount[]).map((b: any) => ({
          bank_name: b.bank_name,
          agency: b.agency,
          account_number: b.account_number,
          account_type: b.account_type,
          description: b.description || '',
          is_active: b.is_active ? 'Sim' : 'Não',
          created_at: new Date(b.created_at).toLocaleDateString('pt-BR'),
        }))
        break
    }

    exportToPDF({
      title: titleMap[activeTab],
      columns,
      rows,
      filename: `${activeTab}.pdf`,
    })
  }

  const handleSuccess = () => {
    loadData()
    setShowPopup(false)
    setEditingItem(null)
  }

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
      <div className="mb-6 relative">
        <h2 className="text-2xl font-bold text-white">Parâmetros Financeiros</h2>
        <p className="text-gray-300 text-sm mt-1">Configure centros de custo, categorias e métodos de pagamento</p>
        
      </div>
      
      {/* Tabs for Parameter Types */}
      <div className="mb-4">
        <div className="bg-white rounded-[16px] p-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleTabChange('centros-custo')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'centros-custo'
                  ? 'bg-[#FD0544] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Centros de Custo
            </button>
            <button
              onClick={() => handleTabChange('categorias')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'categorias'
                  ? 'bg-[#FD0544] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Categorias
            </button>
            <button
              onClick={() => handleTabChange('metodos-pagamento')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'metodos-pagamento'
                  ? 'bg-[#FD0544] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Métodos de Pagamento
            </button>
            <button
              onClick={() => handleTabChange('contas-bancarias')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'contas-bancarias'
                  ? 'bg-[#FD0544] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Conta Bancária
            </button>
          </div>
        </div>
      </div>
      
      <CardTopo
        onCadastrarNovo={handleCreateNew}
        activeTab={activeTab as any}
        onTabChange={handleTabChange}
        onEdit={handleEdit}
        isEditDisabled={selectedIndex === null}
        onDeleteSelected={handleDeleteSelected}
        onCancelMultiSelect={handleCancelMultiSelect}
        isMultiSelectMode={isMultiSelectMode}
        selectedCount={selectedItems.size}
        onSearch={handleSearch}
        showActive={showActive}
        showInactive={showInactive}
        onFilterChange={handleFilterChange}
        onExport={handleExport}
      />
      
      {/* Container principal */}
      <motion.div
        className="bg-white rounded-[16px] p-6 space-y-4 h-full flex flex-col"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full"
          >
            <div className={selectedData && isDesktop ? "lg:col-span-3 h-full flex flex-col" : "lg:col-span-5 h-full flex flex-col"}>
              <ParametersTable
                activeTab={activeTab}
                data={paginatedData}
                loading={loading}
                selectedIndex={selectedIndex}
                onRowClick={handleItemSelect}
                isMultiSelectMode={isMultiSelectMode}
                selectedItems={selectedItems}
              />
            </div>
            
            {isDesktop && selectedData && (
              <div className="lg:col-span-2 h-full flex flex-col">
                <Card className="w-full h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-y-auto flex flex-col scrollbar-hide">
                  <CardContent className="flex-1">
                    <ParameterDetails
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
          </motion.div>
        </AnimatePresence>

        {/* Pagination */}
        {totalFilteredItems > itemsPerPage && (
          <div className="flex flex-col md:flex-row md:items-center p-4 bg-white rounded-lg mt-4 border-t border-gray-200 gap-4">
            <div className="text-sm text-gray-600 text-center md:text-left md:w-1/3">
              Mostrando {totalFilteredItems === 0 ? 0 : ((currentPage - 1) * itemsPerPage) + 1} a{" "}
              {Math.min(currentPage * itemsPerPage, totalFilteredItems)} de um total de {totalFilteredItems}
              {totalFilteredItems !== getCurrentData().length && (
                <span className="text-blue-600 ml-1">
                  (filtrado de {getCurrentData().length} total)
                </span>
              )}
            </div>
            <div className="flex-1 flex items-center justify-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0 text-gray-600 border-gray-300 disabled:opacity-50"
                onClick={goToPreviousPage}
                disabled={currentPage === 1}
              >
                &lt;
              </Button>
              {getPageNumbers().map((page) => (
                <Button
                  key={page}
                  variant={page === currentPage ? "default" : "outline"}
                  size="sm"
                  className={`h-8 w-8 p-0 ${page === currentPage ? "bg-gray-800 text-white" : "text-gray-600 border-gray-300"}`}
                  onClick={() => goToPage(page)}
                >
                  {page}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0 text-gray-600 border-gray-300 disabled:opacity-50"
                onClick={goToNextPage}
                disabled={currentPage === totalPages}
              >
                &gt;
              </Button>
            </div>
            <div className="hidden md:block md:w-1/3"></div>
          </div>
        )}
      </motion.div>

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
                <ParameterDetails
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

      {/* New/Edit Parameter Popup */}
      <AnimatePresence>
        {showPopup && (
          <NewParameterPopup
            open={showPopup}
            onClose={() => {
              setShowPopup(false)
              setEditingItem(null)
            }}
            onSuccess={handleSuccess}
            activeTab={activeTab}
            editingItem={editingItem}
          />
        )}
      </AnimatePresence>
    </>
  )
}