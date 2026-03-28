'use client'

import React, { useState, useRef, useLayoutEffect, useCallback, useEffect } from 'react'

import { CardContent } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { PiUserCirclePlusFill, PiUserGearFill } from 'react-icons/pi'
import { Printer, Funnel, Search } from 'lucide-react'
import { Switch } from '../ui/switch'
import { motion } from 'framer-motion'

interface CardTopoFrotaProps {
  onCadastrarNovo: () => void
  activeTab: 'veiculos' | 'implementos' | 'motoristas' | 'abastecimentos'
  onTabChange: (tab: 'veiculos' | 'implementos' | 'motoristas' | 'abastecimentos') => void
  onEdit: () => void
  isEditDisabled: boolean
  onDeleteSelected?: () => void
  onCancelMultiSelect?: () => void
  isMultiSelectMode?: boolean
  selectedCount?: number
  onSearch?: (value: string) => void
  showActive?: boolean
  showInactive?: boolean
  onFilterChange?: (showActive: boolean, showInactive: boolean) => void
  onExport?: () => void
}

export default function CardTopoFrota({
  onCadastrarNovo,
  activeTab,
  onTabChange,
  onEdit,
  isEditDisabled,
  onDeleteSelected,
  onCancelMultiSelect,
  isMultiSelectMode = false,
  selectedCount = 0,
  onSearch,
  showActive = true,
  showInactive = true,
  onFilterChange,
  onExport,
}: CardTopoFrotaProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({})
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 })
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const filterRef = useRef<HTMLDivElement>(null)

  // Internal state for switches (used as fallback if no external state provided)
  const [internalShowActive, setInternalShowActive] = useState(true);
  const [internalShowInactive, setInternalShowInactive] = useState(true);
  
  // Use external state if provided, otherwise use internal state
  const currentShowActive = showActive ?? internalShowActive;
  const currentShowInactive = showInactive ?? internalShowInactive;
  
  const handleShowActiveChange = (checked: boolean) => {
    if (onFilterChange) {
      onFilterChange(checked, currentShowInactive);
    } else {
      setInternalShowActive(checked);
    }
  };
  
  const handleShowInactiveChange = (checked: boolean) => {
    if (onFilterChange) {
      onFilterChange(currentShowActive, checked);
    } else {
      setInternalShowInactive(checked);
    }
  };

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

  const updateIndicatorPosition = useCallback(() => {
    if (containerRef.current && buttonRefs.current[activeTab]) {
      const containerRect = containerRef.current.getBoundingClientRect()
      const selectedButtonRect = buttonRefs.current[activeTab]!.getBoundingClientRect()

      setIndicatorStyle({
        left: selectedButtonRect.left - containerRect.left,
        width: selectedButtonRect.width,
      })
    }
  }, [activeTab])

  useLayoutEffect(() => {
    updateIndicatorPosition()
  }, [activeTab, updateIndicatorPosition])

  useLayoutEffect(() => {
    window.addEventListener('resize', updateIndicatorPosition)
    return () => {
      window.removeEventListener('resize', updateIndicatorPosition)
    }
  }, [updateIndicatorPosition])

  const handleToggleFilter = () => {
    setIsFilterOpen(!isFilterOpen)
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

  return (
    <motion.div
      className="mb-5"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <CardContent>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Left: Logo + Tabs */}
          <motion.div
            variants={containerVariants}
            className="flex flex-col w-full md:w-auto"
          >
            

            <motion.div
              ref={containerRef}
              className="relative flex items-center bg-white p-2 h-[56px] rounded-[8px] grow overflow-x-auto no-scrollbar"
              variants={itemVariants}
            >
              <div
                className="absolute top-2 bottom-2 bg-[#FD0544] rounded-[6px] transition-all duration-300 ease-in-out"
                style={{ left: indicatorStyle.left, width: indicatorStyle.width }}
              />
              <div className="flex min-w-full justify-start items-center space-x-1">
                {['veiculos', 'implementos', 'motoristas', 'abastecimentos'].map(tab => (
                  <Button
                    key={tab}
                    ref={el => { buttonRefs.current[tab] = el }}
                    className="relative z-10 h-full py-2 px-4 bg-transparent text-[#1B2228] hover:bg-transparent min-w-max"
                    onClick={() => onTabChange(tab as 'veiculos' | 'implementos' | 'motoristas' | 'abastecimentos')}
                  >
                    <span className={`text-base leading-6 ${
                      activeTab === tab
                        ? 'font-semibold text-white'
                        : 'font-normal text-[#1B2228]'
                    }`}>
                      {tab === 'veiculos'
                        ? 'Veículos'
                        : tab === 'implementos'
                          ? 'Implementos'
                          : tab === 'motoristas'
                            ? 'Motoristas'
                            : 'Abastecimentos'}
                    </span>
                  </Button>
                ))}
              </div>
            </motion.div>
          </motion.div>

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
                variant="ghost"
                className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer"
                onClick={onCadastrarNovo}
              >
                <PiUserCirclePlusFill className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-[#FF0000]" />
                <span className="font-normal text-sm sm:text-base whitespace-nowrap">Cadastrar novo</span>
              </Button>

              <Button
                variant="ghost"
                className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer"
                onClick={onEdit}
                disabled={isEditDisabled}
              >
                <PiUserGearFill className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-[#FF0000]" />
                <span className="font-normal text-sm sm:text-base">Editar</span>
              </Button>

              {isMultiSelectMode ? (
                <>
                  <Button
                    variant="ghost"
                    className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer"
                    onClick={onDeleteSelected}
                    disabled={selectedCount === 0}
                  >
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-[#FF0000]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span className="font-normal text-sm sm:text-base">Apagar ({selectedCount})</span>
                  </Button>
                  <Button
                    variant="ghost"
                    className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#485B6B] hover:font-bold hover:cursor-pointer"
                    onClick={onCancelMultiSelect}
                  >
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span className="font-normal text-sm sm:text-base">Cancelar</span>
                  </Button>
                </>
              ) : (
                <Button
                  variant="ghost"
                  className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer"
                  onClick={onDeleteSelected}
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-[#FF0000]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <span className="font-normal text-sm sm:text-base">Apagar</span>
                </Button>
              )}

              <Button
                variant="ghost"
                className="group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer"
                onClick={onExport}
                disabled={!onExport}
              >
                <Printer className="w-4 h-4 sm:w-5 sm:h-5 text-[#485B6B] group-hover:text-[#FF0000]" />
                <span className="font-normal text-sm sm:text-base">Exportar</span>
              </Button>

              <div className="relative" ref={filterRef}>
                <Button
                  variant="ghost"
                  className={`group p-1.5 sm:p-2 gap-1 sm:gap-1.5 text-[#1B2228] hover:bg-transparent hover:text-[#FF0000] hover:font-bold hover:cursor-pointer transition-all duration-200 ${
                    isFilterOpen ? 'bg-gray-50' : ''
                  }`}
                  onClick={handleToggleFilter}
                >
                  <Funnel
                    className={`w-4 h-4 sm:w-5 sm:h-5 transition-all duration-300 ${
                      isFilterOpen ? 'text-[#FF0000] rotate-180' : 'text-[#485B6B]'
                    } group-hover:text-[#FF0000]`}
                  />
                  <span className="font-normal text-sm sm:text-base whitespace-nowrap">Filtrar</span>
                </Button>
                <div
                  className={`absolute top-full left-0 mt-2 z-50 transition-all duration-300 ease-out origin-top ${
                    isFilterOpen
                      ? 'opacity-100 scale-100 translate-y-0'
                      : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
                  }`}
                >
                  <div className="flex flex-col bg-white rounded-2xl border border-gray-200 p-3 sm:p-4 gap-3 w-56 sm:w-64 shadow-lg">
                    <div className="text-sm flex font-semibold text-black border-b border-gray-200 pb-2 mb-3 sm:mb-4">
                      Filtrar
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <Switch checked={currentShowActive} onCheckedChange={handleShowActiveChange} />
                        <label className="text-sm font-poppins text-gray-900">
                          Exibir apenas ativos
                        </label>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch checked={currentShowInactive} onCheckedChange={handleShowInactiveChange} />
                        <label className="text-sm font-poppins text-gray-900">
                          Exibir apenas inativos
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Barra de pesquisa para telas médias - ao lado do Filtrar */}
              <div className="relative hidden lg:block lg:flex-1 lg:max-w-xs">
                <Input
                  type="search"
                  placeholder="Pesquisar..."
                  className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-10 text-[#5E5B5B] border-none"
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
  )
}
