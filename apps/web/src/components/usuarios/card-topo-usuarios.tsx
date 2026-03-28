'use client'

import React, { useState, useRef, useEffect } from 'react'

import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Switch } from '../ui/switch'
import { Search, UserPlusIcon, FilterIcon, Lock, ShieldAlert } from 'lucide-react'
import AdicionarUsuario from './adicionar-usuario'
import ModificarSenha from './modificar-senha'
import GerenciarPermissoes from './gerenciar-permissoes'
import { motion } from 'framer-motion'

interface FilterOptions {
  showActive: boolean
  showInactive: boolean
  roles: string[]
}

interface CardTopoUsuariosProps {
  selected: boolean
  selectedUserData?: Record<string, unknown>
  onSearch?: (term: string) => void
  onFilter?: (filters: FilterOptions) => void
}

export default function CardTopoUsuarios({ selected, selectedUserData, onSearch, onFilter }: CardTopoUsuariosProps) {
  const [showCadastroCard, setShowCadastroCard] = useState(false)
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  
  // Filter states
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [showActive, setShowActive] = useState(true)
  const [showInactive, setShowInactive] = useState(true)
  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const filterRef = useRef<HTMLDivElement>(null)
  
  // Available roles - you might want to fetch these from API
  const availableRoles = ['Administrador', 'Gerente', 'Operador', 'Usuário']

  const handleOpenAddModal = () => setShowCadastroCard(true)
  const handleCloseAddModal = () => setShowCadastroCard(false)
  const handleOpenPasswordModal = () => { if (selected && selectedUserData) setIsPasswordModalOpen(true) }
  const handleClosePasswordModal = () => setIsPasswordModalOpen(false)
  const handleOpenPermissionsModal = () => setIsPermissionsModalOpen(true)
  const handleClosePermissionsModal = () => setIsPermissionsModalOpen(false)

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

  const handleToggleFilter = () => {
    setIsFilterOpen(!isFilterOpen)
  }

  const handleRoleChange = (role: string, checked: boolean) => {
    const newRoles = checked
      ? [...selectedRoles, role]
      : selectedRoles.filter(r => r !== role)
    
    setSelectedRoles(newRoles)
    applyFilters(showActive, showInactive, newRoles)
  }

  const handleStatusFilterChange = (active: boolean, inactive: boolean) => {
    setShowActive(active)
    setShowInactive(inactive)
    applyFilters(active, inactive, selectedRoles)
  }

  const applyFilters = (active: boolean, inactive: boolean, roles: string[]) => {
    if (onFilter) {
      onFilter({
        showActive: active,
        showInactive: inactive,
        roles
      })
    }
  }

  // Close filter dropdown when clicking outside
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

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } }
  const itemVariants = { hidden: { opacity: 0, y: -20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.3 } } }


  return (
    <>
      <motion.div className="mb-5 w-full" variants={containerVariants} initial="hidden" animate="visible">
        <div className="flex flex-col md:flex-row items-center justify-between gap-2 w-full">  
          {/* Actions and Search */}
          <motion.div variants={containerVariants} className="w-full flex flex-col xl:flex-row items-start xl:items-center bg-white p-4 rounded-[16px] gap-4">
            <motion.div variants={itemVariants} className="flex items-center flex-wrap justify-start gap-2">
              <motion.div variants={itemVariants} whileHover="hover" whileTap="tap">
                <Button
                  className="bg-[#FD0544] hover:bg-[#e0043c] text-white font-bold rounded-lg px-4 py-2 flex items-center gap-2 shadow-none border-none"
                  onClick={handleOpenAddModal}
                >
                  <UserPlusIcon className="w-5 h-5 text-white" />
                  <span className="font-normal text-base whitespace-nowrap">Adicionar usuário</span>
                </Button>
              </motion.div>
              <motion.div variants={itemVariants} whileHover="hover" whileTap="tap">
                <Button variant="ghost" className="group p-2 gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold cursor-pointer" disabled={!selected} onClick={handleOpenPasswordModal}>
                  <Lock className={`w-5 h-5 ${selected ? 'text-[#485B6B]' : 'text-[#A8A8A8]'} group-hover:text-[#FF0000]`} />
                  <span className="font-normal text-base whitespace-nowrap">Modificar Senha</span>
                </Button>
              </motion.div>
              <motion.div variants={itemVariants} whileHover="hover" whileTap="tap">
                <Button variant="ghost" className="group p-2 gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold cursor-pointer" onClick={handleOpenPermissionsModal}>
                  <ShieldAlert className="w-5 h-5 text-[#485B6B] group-hover:text-[#FF0000]" />
                  <span className="font-normal text-base whitespace-nowrap">Permissões</span>
                </Button>
              </motion.div>
              <motion.div variants={itemVariants} whileHover="hover" whileTap="tap" className="relative" ref={filterRef}>
                <Button 
                  variant="ghost" 
                  className={`group p-2 gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold cursor-pointer transition-all duration-200 ${isFilterOpen ? 'bg-gray-50' : ''}`}
                  onClick={handleToggleFilter}
                >
                  <FilterIcon className={`w-5 h-5 transition-all duration-300 ${isFilterOpen ? 'text-[#FF0000] rotate-180' : 'text-[#485B6B]'} group-hover:text-[#FF0000]`} />
                  <span className="font-normal text-base whitespace-nowrap">Filtrar</span>
                </Button>

                {/* Filter Dropdown */}
                <div className={`absolute top-full left-0 mt-2 z-50 transition-all duration-300 ease-out origin-top ${isFilterOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'}`}>
                  <div className="flex flex-col bg-white rounded-2xl border border-gray-200 p-4 gap-4 w-80 shadow-lg">
                    <div className="text-sm font-semibold text-black border-b border-gray-200 pb-2">
                      Filtrar Usuários
                    </div>

                    {/* Status Filters */}
                    <div className="space-y-3">
                      <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Status</span>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={showActive}
                          onCheckedChange={(checked) => handleStatusFilterChange(checked, showInactive)}
                        />
                        <label className="text-sm text-gray-900">Exibir usuários ativos</label>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={showInactive}
                          onCheckedChange={(checked) => handleStatusFilterChange(showActive, checked)}
                        />
                        <label className="text-sm text-gray-900">Exibir usuários inativos</label>
                      </div>
                    </div>

                    {/* Role Filters */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Funções</span>
                        {selectedRoles.length > 0 && (
                          <span className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
                            {selectedRoles.length} selecionadas
                          </span>
                        )}
                      </div>
                      <div className="space-y-2 max-h-32 overflow-y-auto">
                        {availableRoles.map((role) => (
                          <div key={role} className="flex items-center gap-3 py-1">
                            <input
                              type="checkbox"
                              id={`role-${role}`}
                              checked={selectedRoles.includes(role)}
                              onChange={(e) => handleRoleChange(role, e.target.checked)}
                              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <label htmlFor={`role-${role}`} className="text-sm text-gray-700 cursor-pointer">
                              {role}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Clear Filters */}
                    {(selectedRoles.length > 0 || !showActive || !showInactive) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedRoles([])
                          setShowActive(true)
                          setShowInactive(true)
                          applyFilters(true, true, [])
                        }}
                        className="text-xs text-red-500 hover:text-red-700 p-1"
                      >
                        Limpar filtros
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
            
            <motion.div variants={itemVariants} className="relative flex-1 min-w-0 w-full">
              <Input
                type="search"
                placeholder="Pesquisar..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-10 text-[#5E5B5B] border-none"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-[#485B6B]" />
            </motion.div>
          </motion.div>
        </div>
      </motion.div>
      {/* Add Modal */}
      <AdicionarUsuario isOpen={showCadastroCard} onClose={handleCloseAddModal} />
      {/* Edit Modal */}
      {/* Editar Usuario Modal */}
      {/* Password Modal */}
      <ModificarSenha 
        isOpen={isPasswordModalOpen} 
        onClose={handleClosePasswordModal}
        userData={selectedUserData}
      />
      
      {/* Permissions Modal */}
      <GerenciarPermissoes
        isOpen={isPermissionsModalOpen}
        onClose={handleClosePermissionsModal}
      />
    </>
  )
}