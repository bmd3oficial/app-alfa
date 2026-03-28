
import { Card, CardContent } from "@/components/ui/card"
import { MapPin, FileDigit, Mail } from "lucide-react"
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

interface Fornecedor {
  id: number
  name: string
  documento: string
  estado: string
  email: string
}

interface FornecedoresTableProps {
  fornecedores: Fornecedor[]
  selectedIndex: number | null
  onRowClick: (itemId: number) => void
  isMultiSelectMode?: boolean
  selectedItems?: Set<number>
}

export default function FornecedoresTable({
  fornecedores,
  selectedIndex,
  onRowClick,
  isMultiSelectMode = false,
  selectedItems = new Set(),
}: FornecedoresTableProps) {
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
      <Card className="rounded-2xl border-none shadow-none bg-white h-full">
        <CardContent className="p-2">
          {/* Mobile view - Card layout */}
          <div className="block lg:hidden">
            {fornecedores.map((fornecedor, index) => {
              const itemId = fornecedor.id
              const isSelected = isMultiSelectMode ? selectedItems.has(itemId) : selectedIndex === index
              return (
                <div
                  key={itemId}
                  className={cn(
                    'p-4 border-b border-gray-200 cursor-pointer transition-all duration-200',
                    isSelected ? 'bg-red-50/50' : 'hover:bg-gray-50'
                  )}
                  onClick={() => onRowClick(itemId)}
                >
                  <div className="space-y-3">
                    {/* Header with name */}
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className={cn(
                          'font-medium text-sm text-gray-800',
                          isSelected && 'font-bold'
                        )}>
                          {fornecedor.name}
                        </h3>
                      </div>
                    </div>
                    
                    {/* Supplier info */}
                    <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                      <div className="flex items-center gap-2">
                        <FileDigit className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="font-medium">Documento:</span>
                          <p className="font-mono text-xs">{fornecedor.documento}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="font-medium">Estado:</span>
                          <p>{fornecedor.estado}</p>
                        </div>
                      </div>
                    </div>

                    {/* Email */}
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="font-medium">E-mail:</span>
                        <p className="truncate">{fornecedor.email}</p>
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
                    Razão Social
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[150px]">
                    Documento
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[100px]">
                    Estado
                  </TableHead>
                  <TableHead className="rounded-r-lg bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[200px]">
                    E-mail
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fornecedores.map((fornecedor, index) => {
                  const itemId = fornecedor.id
                  const isSelected = isMultiSelectMode ? selectedItems.has(itemId) : selectedIndex === index
                  return (
                    <TableRow
                      key={itemId}
                      className={cn(
                        'border-b-0 cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50',
                        isSelected && 'bg-red-50/50',
                      )}
                      onClick={() => onRowClick(itemId)}
                    >
                      <TableCell
                        className={cn(
                          'py-4 px-4 font-medium text-sm text-gray-800 transition-all rounded-l-lg',
                          isSelected &&
                            'font-bold border-y border-l border-red-500',
                        )}
                      >
                        {fornecedor.name}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-4 text-center text-sm text-gray-600 font-mono',
                          isSelected && 'border-y border-red-500',
                        )}
                      >
                        {fornecedor.documento}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-4 text-center text-sm text-gray-600',
                          isSelected && 'border-y border-red-500',
                        )}
                      >
                        {fornecedor.estado}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'py-4 px-4 text-center text-sm text-gray-600 rounded-r-lg',
                          isSelected &&
                            'border-y border-r border-red-500',
                        )}
                      >
                        {fornecedor.email}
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