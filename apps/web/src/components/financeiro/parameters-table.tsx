'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { Badge } from '../ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table'
import { Card, CardContent } from '../ui/card'
import { cn } from '@/lib/utils'

export interface CostCenter {
  id: number
  code: string
  name: string
  description?: string
  is_active: boolean
  created_at: string
}

export interface Category {
  id: number
  name: string
  description?: string
  is_active: boolean
  created_at: string
}

export interface PaymentMethod {
  id: number
  name: string
  description?: string
  is_active: boolean
  created_at: string
}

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

interface ParametrosTableProps {
  activeTab: 'centros-custo' | 'categorias' | 'metodos-pagamento' | 'contas-bancarias'
  data: ParameterItem[]
  loading: boolean
  selectedIndex: number | null
  onRowClick: (itemId: number) => void
  isMultiSelectMode?: boolean
  selectedItems?: Set<number>
}

export default function ParametrosTable({
  activeTab,
  data,
  loading,
  selectedIndex,
  onRowClick,
  isMultiSelectMode = false,
  selectedItems = new Set(),
}: ParametrosTableProps) {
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

  const getColumns = () => {
    switch (activeTab) {
      case 'centros-custo':
        return [
          { key: 'code', label: 'Código', width: 'min-w-[100px]' },
          { key: 'name', label: 'Nome', width: 'min-w-[200px]' },
          { key: 'description', label: 'Descrição', width: 'min-w-[200px]' },
          { key: 'status', label: 'Status', width: 'min-w-[100px]' },
        ]
      case 'contas-bancarias':
        return [
          { key: 'bank_info', label: 'Banco', width: 'min-w-[200px]' },
          { key: 'name', label: 'Nome da Conta', width: 'min-w-[200px]' },
          { key: 'account_info', label: 'Conta/Agência', width: 'min-w-[150px]' },
          { key: 'account_type', label: 'Tipo', width: 'min-w-[120px]' },
          { key: 'status', label: 'Status', width: 'min-w-[100px]' },
        ]
      default:
        return [
          { key: 'name', label: 'Nome', width: 'min-w-[200px]' },
          { key: 'description', label: 'Descrição', width: 'min-w-[200px]' },
          { key: 'status', label: 'Status', width: 'min-w-[100px]' },
        ]
    }
  }

  if (loading) {
    return (
      <Card className="rounded-2xl border-none shadow-sm">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FD0544]"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (data.length === 0) {
    return (
      <Card className="rounded-2xl border-none shadow-sm">
        <CardContent className="p-8">
          <div className="text-center text-gray-500">
            <p className="text-lg font-medium mb-2">Nenhum registro encontrado</p>
            <p className="text-sm">Adicione novos itens para começar</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const columns = getColumns()

  return (
    <motion.div variants={tableVariants} initial="hidden" animate="visible">
      <Card className="rounded-2xl border-none shadow-sm h-full">
        <CardContent className="p-2">
          {/* Mobile view - Card layout */}
          <div className="block lg:hidden">
            {data.map((item, index) => {
              const itemId = item.id
              const isSelected = isMultiSelectMode ? selectedItems.has(itemId) : selectedIndex === index
              return (
                <div
                  key={itemId}
                  className={cn(
                    'p-4 border-b border-gray-200 cursor-pointer transition-all duration-200',
                    !item.is_active && 'opacity-50',
                    isSelected ? 'bg-red-50/50' : 'hover:bg-gray-50'
                  )}
                  onClick={() => onRowClick(itemId)}
                >
                  <div className="space-y-3">
                    {/* Header with name and status */}
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className={cn(
                          'font-medium text-sm text-gray-800',
                          isSelected && 'font-bold'
                        )}>
                          {'name' in item ? item.name : 'bank_name' in item ? item.bank_name : ''}
                        </h3>
                        {activeTab === 'centros-custo' && 'code' in item && (
                          <p className="text-xs text-gray-500 mt-1">{item.code}</p>
                        )}
                        {activeTab === 'contas-bancarias' && 'bank_name' in item && (
                          <div className="flex items-center gap-2 mt-1">
                            {item.bank_image && (
                              <img 
                                src={item.bank_image} 
                                alt={item.bank_name}
                                className="w-4 h-4 rounded object-contain bg-white border border-gray-200"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none'
                                }}
                              />
                            )}
                            <p className="text-xs text-gray-500">{item.bank_name}</p>
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <Badge
                          className={cn(
                            'text-xs font-semibold rounded-full',
                            item.is_active
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-500'
                          )}
                        >
                          {item.is_active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    </div>
                    
                    {/* Bank account specific info */}
                    {activeTab === 'contas-bancarias' && 'account_number' in item && 'agency' in item && (
                      <div className="text-xs text-gray-600">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="font-medium">Conta:</span>
                            <p className="font-mono">{item.account_number}</p>
                          </div>
                          <div>
                            <span className="font-medium">Agência:</span>
                            <p className="font-mono">{item.agency}</p>
                          </div>
                        </div>
                        {'account_type' in item && (
                          <div className="mt-2">
                            <span className="font-medium">Tipo:</span>
                            <p>{item.account_type}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Description */}
                    {item.description && (
                      <div className="text-xs text-gray-600">
                        <span className="font-medium">Descrição:</span>
                        <p>{item.description}</p>
                      </div>
                    )}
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
                  {columns.map((column, index) => (
                    <TableHead 
                      key={column.key}
                      className={cn(
                        'bg-gray-100 text-gray-600 font-semibold text-sm',
                        column.width,
                        index === 0 && 'rounded-l-lg',
                        index === columns.length - 1 && 'rounded-r-lg',
                        column.key === 'status' && 'text-center'
                      )}
                    >
                      {column.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((item, index) => {
                  const itemId = item.id
                  const isSelected = isMultiSelectMode ? selectedItems.has(itemId) : selectedIndex === index
                  return (
                    <TableRow
                      key={itemId}
                      className={cn(
                        'border-b-0 cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50',
                        !item.is_active && 'opacity-50',
                        isSelected && 'bg-red-50/50'
                      )}
                      onClick={() => onRowClick(itemId)}
                    >
                      {columns.map((column, colIndex) => (
                        <TableCell
                          key={column.key}
                          className={cn(
                            'py-4 px-4 text-sm text-gray-800',
                            column.key === 'name' && 'font-medium',
                            column.key === 'code' && 'font-mono',
                            column.key === 'status' && 'text-center',
                            colIndex === 0 && isSelected && 'border-y border-l border-red-500 rounded-l-lg font-bold',
                            colIndex === columns.length - 1 && isSelected && 'border-y border-r border-red-500 rounded-r-lg',
                            colIndex > 0 && colIndex < columns.length - 1 && isSelected && 'border-y border-red-500'
                          )}
                        >
                          {column.key === 'code' ? (
                            'code' in item ? item.code : '-'
                          ) : column.key === 'name' ? (
                            'name' in item ? item.name : 'bank_name' in item ? item.bank_name : '-'
                          ) : column.key === 'bank_info' ? (
                            'bank_name' in item ? (
                              <div className="flex items-center gap-2">
                                {item.bank_image && (
                                  <img 
                                    src={item.bank_image} 
                                    alt={item.bank_name}
                                    className="w-6 h-6 rounded object-contain bg-white border border-gray-200"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none'
                                    }}
                                  />
                                )}
                                <span>{item.bank_name}</span>
                              </div>
                            ) : '-'
                          ) : column.key === 'account_info' ? (
                            'account_number' in item && 'agency' in item ? (
                              <div className="font-mono text-xs">
                                <div>Conta: {item.account_number}</div>
                                <div>Agência: {item.agency}</div>
                              </div>
                            ) : '-'
                          ) : column.key === 'account_type' ? (
                            'account_type' in item ? item.account_type : '-'
                          ) : column.key === 'description' ? (
                            item.description || '-'
                          ) : column.key === 'status' ? (
                            <Badge
                              className={cn(
                                'text-xs px-2 py-1 rounded-full font-semibold',
                                item.is_active
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-gray-100 text-gray-500'
                              )}
                            >
                              {item.is_active ? 'Ativo' : 'Inativo'}
                            </Badge>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                      ))}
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