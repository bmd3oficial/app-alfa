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
import { Clock, Truck, User, MapPin, Fuel } from "lucide-react";

type Supply = {
  id: number;
  fornecedor: string;
  data_hora: string;
  placa: string;
  motorista: string;
  km: string;
  cliente?: string;
};

interface SuppliesTableProps {
  supplies: Supply[];
  selectedId: number | null;
  onRowClick: (itemId: number) => void;
  isMultiSelectMode?: boolean;
  selectedItems?: Set<number>;
}

export function SuppliesTable({
  supplies,
  selectedId,
  onRowClick,
  isMultiSelectMode = false,
  selectedItems = new Set(),
}: SuppliesTableProps) {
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

  const formatDateTime = (dataHora: string) => {
    try {
      const date = new Date(dataHora);
      return date.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dataHora;
    }
  };

  return (
    <motion.div variants={tableVariants} initial="hidden" animate="visible">
      <Card className="rounded-2xl border-none bg-white shadow-none h-full">
        <CardContent className="p-2">
          {/* Mobile view - Card layout */}
          <div className="block lg:hidden">
            {supplies.map((supply, index) => {
              const itemId = supply.id;
              const isSelected = isMultiSelectMode
                ? selectedItems.has(itemId)
                : selectedId === itemId;
              return (
                <div
                  key={itemId}
                  className={cn(
                    "p-4 border-b border-gray-200 cursor-pointer transition-all duration-200",
                    isSelected ? "bg-red-50/50" : "hover:bg-gray-50"
                  )}
                  onClick={() => onRowClick(itemId)}
                >
                  <div className="space-y-3">
                    {/* Header with fornecedor */}
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3
                          className={cn(
                            "font-medium text-sm text-gray-800",
                            isSelected && "font-bold"
                          )}
                        >
                          {supply.fornecedor}
                        </h3>
                      </div>
                    </div>
                    {/* Supply info */}
                    <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                      <div>
                        <span className="font-medium flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Data e Hora:
                        </span>
                        <p>{formatDateTime(supply.data_hora)}</p>
                      </div>
                      <div>
                        <span className="font-medium flex items-center gap-2">
                          <Truck className="w-4 h-4 text-gray-400" />
                          Placa:
                        </span>
                        <p className="font-mono">{supply.placa}</p>
                      </div>
                      <div>
                        <span className="font-medium flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          Motorista:
                        </span>
                        <p className="truncate">{supply.motorista}</p>
                      </div>
                      <div>
                        <span className="font-medium flex items-center gap-2">
                          <Fuel className="w-4 h-4 text-gray-400" />
                          KM:
                        </span>
                        <p>{supply.km}</p>
                      </div>
                      <div>
                        <span className="font-medium flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          Cliente:
                        </span>
                        <p className="truncate">{supply.cliente || "-"}</p>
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
                    Fornecedor
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[140px]">
                    Data e Hora
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    Placa
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[150px]">
                    Motorista
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    Kilometragem
                  </TableHead>
                  <TableHead className="rounded-r-lg bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[180px]">
                    Cliente (Município)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {supplies.map((supply, index) => {
                  const itemId = supply.id;
                  const isSelected = isMultiSelectMode
                    ? selectedItems.has(itemId)
                    : selectedId === index;
                  return (
                    <TableRow
                      key={itemId}
                      className={cn(
                        "border-b-0 cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50",
                        isSelected && "bg-red-50/50"
                      )}
                      onClick={() => onRowClick(itemId)}
                    >
                      <TableCell
                        className={cn(
                          "py-4 px-4 font-medium text-sm text-gray-800 transition-all rounded-l-lg",
                          isSelected &&
                            "font-bold border-y border-l border-red-500"
                        )}
                      >
                        {supply.fornecedor}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {formatDateTime(supply.data_hora)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600 font-mono",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {supply.placa}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {supply.motorista}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {supply.km}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600 rounded-r-lg",
                          isSelected && "border-y border-r border-red-500"
                        )}
                      >
                        {supply.cliente || "-"}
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
