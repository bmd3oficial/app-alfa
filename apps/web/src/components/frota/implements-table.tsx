'use client'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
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
import { Implement } from '@/lib/frota'

interface ImplementsTableProps {
  implementItems: Implement[]
  selectedIndex: number | null
  onRowClick: (index: number) => void
}

export function ImplementsTable({
  implementItems,
  selectedIndex,
  onRowClick,
}: ImplementsTableProps) {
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
            {implementItems.map((implement, index) => (
              <div
                key={implement.id}
                className={cn(
                  'p-4 border-b border-gray-200 cursor-pointer transition-all duration-200',
                  selectedIndex === index ? 'bg-red-50/50' : 'hover:bg-gray-50'
                )}
                onClick={() => onRowClick(index)}
              >
                <div className="space-y-3">
                  {/* Header with model and plate */}
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className={cn(
                        'font-medium text-sm text-gray-800',
                        selectedIndex === index && 'font-bold'
                      )}>
                        {implement.modelo}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">{implement.placa || '-'}</p>
                    </div>
                    <div className="text-right">
                      <Badge
                        variant="success"
                        className={cn(
                          'text-xs font-semibold bg-blue-100 text-blue-800'
                        )}
                      >
                        {implement.tipo}
                      </Badge>
                    </div>
                  </div>
                  
                  {/* Implement info */}
                  <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                    <div>
                      <span className="font-medium">Chassi:</span>
                      <p className="font-mono text-xs">{implement.chassi}</p>
                    </div>
                    <div>
                      <span className="font-medium">Ano:</span>
                      <p>{implement.ano || '-'}</p>
                    </div>
                  </div>

                  {/* Linked vehicle */}
                  <div className="text-xs text-gray-600">
                    <span className="font-medium">Veículo Vinculado:</span>
                    <p className="mt-1">{implement.veiculo?.placa || 'Nenhum'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop view - Table layout */}
          <div className="hidden lg:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-none hover:bg-transparent">
                  <TableHead className="rounded-l-lg bg-gray-100 text-gray-600 font-semibold px-3 text-sm min-w-[150px]">
                    Modelo
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    Placa
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[100px]">
                    Tipo
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[140px]">
                    Chassi
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[80px]">
                    Ano
                  </TableHead>
                  <TableHead className="rounded-r-lg bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[150px]">
                    Veículo Vinculado
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {implementItems.map((implement, index) => (
                  <TableRow
                    key={implement.id}
                    className={cn(
                      'border-b-0 cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50',
                      selectedIndex === index && 'bg-red-50/50'
                    )}
                    onClick={() => onRowClick(index)}
                  >
                    <TableCell
                      className={cn(
                        'py-4 px-4 font-medium text-sm text-gray-800 transition-all rounded-l-lg',
                        selectedIndex === index && 'font-bold border-y border-l border-red-500'
                      )}
                    >
                      {implement.modelo}
                    </TableCell>
                    <TableCell
                      className={cn(
                        'py-4 px-2 text-center text-sm text-gray-600',
                        selectedIndex === index && 'border-y border-red-500'
                      )}
                    >
                      {implement.placa || '-'}
                    </TableCell>
                    <TableCell
                      className={cn(
                        'py-4 px-2 text-center',
                        selectedIndex === index && 'border-y border-red-500'
                      )}
                    >
                      <Badge
                        variant="success"
                        className="text-xs font-semibold bg-blue-100 text-blue-800"
                      >
                        {implement.tipo}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className={cn(
                        'py-4 px-2 text-center text-sm text-gray-600 font-mono',
                        selectedIndex === index && 'border-y border-red-500'
                      )}
                    >
                      {implement.chassi}
                    </TableCell>
                    <TableCell
                      className={cn(
                        'py-4 px-2 text-center text-sm text-gray-600',
                        selectedIndex === index && 'border-y border-red-500'
                      )}
                    >
                      {implement.ano || '-'}
                    </TableCell>
                    <TableCell
                      className={cn(
                        'py-4 px-2 text-center text-sm text-gray-600 rounded-r-lg',
                        selectedIndex === index && 'border-y border-r border-red-500'
                      )}
                    >
                      {implement.veiculo?.placa || '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}