
'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { ContractList as Contract, contractsAPI } from '@/lib/contracts'
import { formatCurrency, formatDate } from '@/lib/contracts'
import { useState, useEffect } from 'react'

interface ContratosTableProps {
  contratos?: Contract[]
  selectedIndex: number | null
  onItemSelect: (index: number) => void
  isMultiSelectMode?: boolean
  selectedItems?: Set<number>
  loading?: boolean
}

export default function ContratosTable({
  contratos = [],
  selectedIndex,
  onItemSelect,
  isMultiSelectMode = false,
  selectedItems = new Set(),
  loading = false
}: ContratosTableProps) {
  // State to store contract quantities loaded on demand
  const [contractQuantities, setContractQuantities] = useState<Record<number, number>>({})
  const [loadingQuantities, setLoadingQuantities] = useState<Set<number>>(new Set())

  // Function to load contract quantity
  const loadContractQuantity = async (contractId: number) => {
    if (contractQuantities[contractId] !== undefined || loadingQuantities.has(contractId)) {
      return // Already loaded or loading
    }

    setLoadingQuantities(prev => new Set([...prev, contractId]))
    try {
      const contractDetails = await contractsAPI.getContract(contractId)
      setContractQuantities(prev => ({
        ...prev,
        [contractId]: contractDetails.total_quantity || 0
      }))
    } catch (error) {
      console.error(`Error loading quantity for contract ${contractId}:`, error)
      setContractQuantities(prev => ({
        ...prev,
        [contractId]: 0
      }))
    } finally {
      setLoadingQuantities(prev => {
        const newSet = new Set(prev)
        newSet.delete(contractId)
        return newSet
      })
    }
  }

  // Load quantities for visible contracts
  useEffect(() => {
    contratos.forEach(contrato => {
      loadContractQuantity(contrato.id)
    })
  }, [contratos])

  const tableVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-400">Carregando contratos...</div>
      </div>
    )
  }

  if (!contratos || contratos.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-400">Nenhum contrato encontrado</div>
      </div>
    )
  }

  return (
    <motion.div variants={tableVariants} initial="hidden" animate="visible">
      <Card className="rounded-2xl border-none shadow-none bg-white h-full">
        <CardContent className="p-2">
          {/* Mobile view - Card layout */}
          <div className="block lg:hidden">
            {contratos.map((contrato, index) => {
              const isSelected = isMultiSelectMode ? selectedItems.has(contrato.id) : selectedIndex === index
              return (
                <div
                  key={contrato.id}
                  className={cn(
                    'p-4 border-b border-gray-200 cursor-pointer transition-all duration-200',
                    contrato.status === 'Inativo' && 'opacity-50',
                    isSelected ? 'bg-red-50/50' : 'hover:bg-gray-50'
                  )}
                  onClick={() => onItemSelect(index)}
                >
                  <div className="space-y-3">
                    {/* Header with contract number and status */}
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className={cn(
                          'font-medium text-sm text-gray-800',
                          isSelected && 'font-bold'
                        )}>
                          {contrato.title}
                        </h3>
                        <p className="text-xs text-gray-600 mt-1">
                          {contrato.contract_number ? `Contrato #${contrato.contract_number}` : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant={contrato.status === 'Ativo' ? 'success' : 'secondary'}
                          className={cn(
                            'text-xs font-semibold',
                            contrato.status === 'Ativo'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-500',
                            isSelected && contrato.status === 'Inativo' && 'font-bold'
                          )}
                        >
                          {contrato.status}
                        </Badge>
                      </div>
                    </div>
                    
                    {/* Contract info */}
                    <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                      <div>
                        <span className="font-medium">Quantidade:</span>
                        <p>{(() => {
                          const quantity = contractQuantities[contrato.id];
                          const isLoading = loadingQuantities.has(contrato.id);
                          if (isLoading) return 'Carregando...';
                          if (contrato.unit_type === 'TONELADA_LIVRE' && quantity === -1) {
                            return 'Ilimitado';
                          }
                          return quantity ? `${quantity.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} t` : '0,00 t';
                        })()}</p>
                      </div>
                      <div>
                        <span className="font-medium">Progresso:</span>
                        <p>{contrato.progress_percentage}%</p>
                      </div>
                      <div>
                        <span className="font-medium">Cliente:</span>
                        <p>{contrato.client_name || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="font-medium">Fim:</span>
                        <p>{formatDate(contrato.end_date)}</p>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${contrato.progress_percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Desktop view - Table layout */}
          <div className="hidden lg:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-none hover:bg-transparent">
                  {isMultiSelectMode && (
                    <TableHead className="bg-gray-100 text-gray-600 font-semibold px-1 text-sm w-12">
                    </TableHead>
                  )}
                  <TableHead className="bg-gray-100 rounded-l-lg text-gray-600 font-semibold px-4 text-sm min-w-[150px]">
                    Título
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[200px]">
                    Cliente
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    Quantidade (t)
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[100px]">
                    Fim
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[100px]">
                    Status
                  </TableHead>
                  <TableHead className="rounded-r-lg bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[150px]">
                    Progresso
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contratos.map((contrato, index) => {
                  const isSelected = isMultiSelectMode ? selectedItems.has(contrato.id) : selectedIndex === index
                  return (
                    <TableRow
                      key={contrato.id}
                      className={cn(
                        'border-b-0 cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50',
                        contrato.status === 'Inativo' && 'opacity-50',
                        isSelected && 'bg-red-50/50'
                      )}
                      onClick={() => onItemSelect(index)}
                    >
                      {isMultiSelectMode && (
                        <TableCell
                          className={cn(
                            'py-4 px-4',
                            isSelected && 'border-y border-l border-red-500'
                          )}
                        >
                          <Checkbox
                            checked={selectedItems.has(contrato.id)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </TableCell>
                      )}
                      <TableCell
                        className={cn(
                          'py-4 px-4 font-medium text-sm text-gray-800 transition-all text-center',
                          isMultiSelectMode ? 'rounded-l-lg' : '',
                          isSelected && 'border-y border-l border-red-500'
                        )}
                      >
                        {contrato.title}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-4 text-sm text-gray-600 text-center',
                          isSelected && 'border-y border-red-500'
                        )}
                      >
                        {contrato.client_name || 'N/A'}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-4 text-sm text-gray-600 text-center',
                          isSelected && 'border-y border-red-500'
                        )}
                      >
                        {(() => {
                          const quantity = contractQuantities[contrato.id];
                          const isLoading = loadingQuantities.has(contrato.id);
                          if (isLoading) return 'Carregando...';
                          if (contrato.unit_type === 'TONELADA_LIVRE' && quantity === -1) {
                            return 'Ilimitado';
                          }
                          return quantity ? `${quantity.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} t` : '0,00 t';
                        })()}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-4 text-sm text-gray-600',
                          isSelected && 'border-y border-red-500'
                        )}
                      >
                        {formatDate(contrato.end_date)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-4 text-center',
                          isSelected && 'border-y border-red-500'
                        )}
                      >
                        <Badge
                          variant={contrato.status === 'Ativo' ? 'success' : 'secondary'}
                          className={cn(
                            'text-xs font-semibold',
                            contrato.status === 'Ativo'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-500',
                            isSelected && contrato.status === 'Inativo' && 'font-bold'
                          )}
                        >
                          {contrato.status}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-4 text-sm text-gray-600 text-center rounded-r-lg',
                          isSelected && 'border-y border-r border-red-500'
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-green-500 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${contrato.progress_percentage}%` }}
                            />
                          </div>
                          <span className="text-sm  text-gray-600">{contrato.progress_percentage}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

