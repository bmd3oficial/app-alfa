"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Incident } from "@/lib/ocorrencias";

interface OccurrencesTableProps {
  incidents: Incident[];
  selectedIndex: number | null;
  onRowClick: (index: number) => void;
}

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case 'Pendente':
      return 'bg-[#E8ECEF] text-[#333333]'
    case 'Em andamento':
      return 'bg-[#9BE7FC] text-[#333333]'
    case 'Concluída':
      return 'bg-[#B7FDAC] text-[#333333]'
    case 'Não resolvida':
      return 'bg-[#FFD260] text-[#333333]'
    default:
      return 'bg-gray-200 text-gray-800'
  }
};

// Utility function to format currency
const formatCurrency = (value: number | string | undefined): string => {
  if (!value || Number(value) <= 0) return ''
  
  const numValue = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(numValue)) return ''
  
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numValue)
}

export function OccurrencesTable({
  incidents,
  selectedIndex,
  onRowClick,
}: OccurrencesTableProps) {
  const tableVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  };

  return (
    <motion.div variants={tableVariants} initial="hidden" animate="visible">
      <Card className="rounded-2xl border-none bg-white shadow-none h-full">
        <CardContent className="p-2">
          {/* Mobile view - Card layout */}
          <div className="block lg:hidden">
            {incidents.map((incident, index) => {
              const isSelected = selectedIndex === index;
              return (
                <div
                  key={incident.id}
                  className={cn(
                    "p-4 border-b border-gray-200 cursor-pointer transition-all duration-200",
                    isSelected ? "bg-gray-100" : "hover:bg-gray-50"
                  )}
                  onClick={() => onRowClick(index)}
                >
                  <div className="space-y-3">
                    {/* Header with incident type and status */}
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3
                          className={cn(
                            "font-medium text-sm text-gray-800",
                            isSelected && "font-bold"
                          )}
                        >
                          {incident.incident_type === 'Outros' && incident.custom_incident_type 
                            ? `${incident.incident_type}: ${incident.custom_incident_type}`
                            : incident.incident_type}
                        </h3>
                        {formatCurrency(incident.value) && (
                          <div className="text-xs text-green-600 font-medium mt-1">
                            {formatCurrency(incident.value)}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <Badge
                          className={cn(
                            "text-xs font-semibold",
                            getStatusBadgeClass(incident.status),
                            isSelected && "font-bold"
                          )}
                        >
                          {incident.status}
                        </Badge>
                      </div>
                    </div>

                    {/* Incident info */}
                    <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                      <div>
                        <span className="font-medium">Motorista:</span>
                        <p>{incident.driver}</p>
                      </div>
                      <div>
                        <span className="font-medium">Localização:</span>
                        <p>{incident.location}</p>
                      </div>
                      <div>
                        <span className="font-medium">Data:</span>
                        <p>{incident.date}</p>
                      </div>
                      <div>
                        <span className="font-medium">Hora:</span>
                        <p>{incident.time}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop view - Table layout */}
          <div className="hidden lg:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-none hover:bg-transparent">
                  <TableHead className="rounded-l-lg bg-gray-100 text-gray-600 font-semibold px-3 text-sm min-w-[200px]">
                    Ocorrência
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[150px]">
                    Motorista
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[150px]">
                    Localização
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[100px]">
                    Data
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[100px]">
                    Hora
                  </TableHead>
                  <TableHead className="rounded-r-lg bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incidents.map((incident, index) => {
                  const isSelected = selectedIndex === index;
                  return (
                    <TableRow
                      key={incident.id}
                      className={cn(
                        "border-b-0 cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50",
                        isSelected && "bg-gray-100"
                      )}
                      onClick={() => onRowClick(index)}
                    >
                      <TableCell
                        className={cn(
                          "py-4 px-4 font-medium text-sm text-gray-800 transition-all rounded-l-lg",
                          isSelected && "font-bold text-gray-900"
                        )}
                      >
                        <div className="space-y-1">
                          <div>
                            {incident.incident_type === 'Outros' && incident.custom_incident_type 
                              ? `${incident.incident_type}: ${incident.custom_incident_type}`
                              : incident.incident_type}
                          </div>
                          {formatCurrency(incident.value) && (
                            <div className="text-xs text-green-600 font-medium">
                              {formatCurrency(incident.value)}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "text-gray-900 font-medium"
                        )}
                      >
                        {incident.driver}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "text-gray-900 font-medium"
                        )}
                      >
                        {incident.location}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "text-gray-900 font-medium"
                        )}
                      >
                        {incident.date}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "text-gray-900 font-medium"
                        )}
                      >
                        {incident.time}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm rounded-r-lg"
                        )}
                      >
                        <Badge
                          className={cn(
                            "text-xs font-semibold",
                            getStatusBadgeClass(incident.status),
                            isSelected && "font-bold"
                          )}
                        >
                          {incident.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}