"use client";

import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { isValid } from 'date-fns'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { Driver } from '@/lib/frota';

interface DriversTableProps {
  drivers: Driver[];
  selectedIndex: number | null;
  onRowClick: (index: number) => void;
  isMultiSelectMode?: boolean;
  selectedItems?: Set<number>;
}

export function DriversTable({
  drivers,
  selectedIndex,
  onRowClick,
  isMultiSelectMode = false,
  selectedItems = new Set(),
}: DriversTableProps) {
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

  return (
    <motion.div variants={tableVariants} initial="hidden" animate="visible">
      <Card className="rounded-2xl border-none bg-white shadow-none h-full">
        <CardContent className="p-2">
          {/* Mobile view - Card layout */}
          <div className="block lg:hidden">
            {drivers.map((driver, index) => {
              const itemId = driver.id
              const isSelected = isMultiSelectMode ? selectedItems.has(itemId) : selectedIndex === index
              return (
                <div
                  key={itemId}
                  className={cn(
                    'p-4 border-b border-gray-200 cursor-pointer transition-all duration-200',
                    isSelected ? 'bg-red-50/50' : 'hover:bg-gray-50'
                  )}
                  onClick={() => onRowClick(index)}
                >
                  <div className="space-y-3">
                    {/* Header with name and status */}
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className={cn(
                          'font-medium text-sm text-gray-800',
                          isSelected && 'font-bold'
                        )}>
                          {driver.nome}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1">CNH: {driver.cnh}</p>
                      </div>
                      <div className="text-right space-y-2">
                        <Badge
                          variant={driver.laudo_toxicologico === 'Aprovado' ? 'default' : 'secondary'}
                          className={cn(
                            'text-xs font-semibold',
                            driver.laudo_toxicologico === 'Aprovado'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-gray-100 text-gray-500',
                            isSelected && 'font-bold'
                          )}
                        >
                          {driver.laudo_toxicologico}
                        </Badge>
                        <Badge
                          variant={driver.status === 'Ativo' ? 'success' : 'secondary'}
                          className={cn(
                            'text-xs font-semibold',
                            driver.status === 'Ativo'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-500',
                            isSelected && 'font-bold'
                          )}
                        >
                          {driver.status || 'Ativo'}
                        </Badge>
                      </div>
                    </div>
                    
                    {/* Driver info */}
                    <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                      <div>
                        <span className="font-medium">Vencimento CNH:</span>
                        <p>{driver.vencimento_cnh ? (() => {
                          try {
                            const date = new Date(driver.vencimento_cnh);
                            return isValid(date) ? date.toLocaleDateString('pt-BR') : '-';
                          } catch {
                            return '-';
                          }
                        })() : '-'}</p>
                      </div>
                      <div>
                        <span className="font-medium">Local:</span>
                        <p className="truncate">{driver.endereco}</p>
                      </div>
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
                  <TableHead className="rounded-l-lg bg-gray-100 text-gray-600 font-semibold px-3 text-sm min-w-[200px]">
                    Nome
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    CNH
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[140px]">
                    Laudo Toxicológico
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[140px]">
                    Vencimento CNH
                  </TableHead>
                  <TableHead className="rounded-r-lg bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[100px]">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drivers.map((driver, index) => {
                  const itemId = driver.id
                  const isSelected = isMultiSelectMode ? selectedItems.has(itemId) : selectedIndex === index
                  return (
                    <TableRow
                      key={itemId}
                      className={cn(
                        'border-b-0 cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50',
                        isSelected && 'bg-red-50/50',
                      )}
                      onClick={() => onRowClick(index)}
                    >
                      <TableCell
                        className={cn(
                          'py-4 px-4 font-medium text-sm text-gray-800 transition-all rounded-l-lg',
                          isSelected && 'font-bold border-y border-l border-red-500',
                        )}
                      >
                        {driver.nome}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-2 text-center text-sm text-gray-600',
                          isSelected && 'border-y border-red-500',
                        )}
                      >
                        {driver.cnh}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-2 text-center',
                          isSelected && 'border-y border-red-500',
                        )}
                      >
                        <Badge
                          variant={driver.laudo_toxicologico === 'Aprovado' ? 'default' : 'secondary'}
                          className={cn(
                            'text-xs font-semibold',
                            driver.laudo_toxicologico === 'Aprovado'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-gray-100 text-gray-500',
                            isSelected && 'font-bold'
                          )}
                        >
                          {driver.laudo_toxicologico}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-2 text-center text-sm text-gray-600',
                          isSelected && 'border-y border-red-500',
                        )}
                      >
                        {driver.vencimento_cnh ? (() => {
                          try {
                            const date = new Date(driver.vencimento_cnh);
                            return isValid(date) ? date.toLocaleDateString('pt-BR') : '-';
                          } catch {
                            return '-';
                          }
                        })() : '-'}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-2 text-center rounded-r-lg',
                          isSelected && 'border-y border-r border-red-500',
                        )}
                      >
                        <Badge
                          variant={driver.status === 'Ativo' ? 'success' : 'secondary'}
                          className={cn(
                            'text-xs font-semibold',
                            driver.status === 'Ativo'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-500',
                            isSelected && 'font-bold'
                          )}
                        >
                          {driver.status || 'Ativo'}
                        </Badge>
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
  );
}