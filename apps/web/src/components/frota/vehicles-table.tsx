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
import { Vehicle } from "@/lib/frota";

interface VehiclesTableProps {
  vehicles: Vehicle[];
  selectedIndex: number | null;
  onRowClick: (indexOrId: number) => void; // Flexible to handle index or ID
  isMultiSelectMode?: boolean;
  selectedItems?: Set<number>;
}

const getIpvaBadgeClass = (ipvaStatus: string | null | undefined) => {
  switch (ipvaStatus) {
    case "Próximo ao vencimento":
      return "bg-[#FFD260] text-[#333333]";
    case "Vencido":
      return "bg-[#FDBFCF] text-[#333333]";
    case "Pago":
      return "bg-[#B7FDAC] text-[#333333]";
    default:
      return "bg-gray-100 text-gray-500";
  }
};

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case "Disponível":
      return "bg-green-100 text-green-700";
    case "Em rota":
      return "bg-blue-100 text-blue-700";
    case "Em Manutenção":
      return "bg-orange-100 text-orange-700";
    default:
      return "bg-gray-100 text-gray-500";
  }
};

export function VehiclesTable({
  vehicles,
  selectedIndex,
  onRowClick,
  isMultiSelectMode = false,
  selectedItems = new Set(),
}: VehiclesTableProps) {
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
            {vehicles.map((vehicle, index) => {
              const itemId = vehicle.id ?? index; // Fallback to index if id is undefined
              const isSelected = isMultiSelectMode
                ? selectedItems.has(itemId)
                : selectedIndex === itemId;
              return (
                <div
                  key={itemId}
                  className={cn(
                    "p-4 border-b border-gray-200 cursor-pointer transition-all duration-200",
                    vehicle.status === "Em Manutenção" && "opacity-50",
                    isSelected ? "bg-red-50/50" : "hover:bg-gray-50"
                  )}
                  onClick={() => {
                    console.log("Mobile row clicked, index:", index, "id:", vehicle.id); // Debug log
                    onRowClick(index); // Revert to index for compatibility
                  }}
                >
                  <div className="space-y-3">
                    {/* Header with model and status */}
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3
                          className={cn(
                            "font-medium text-sm text-gray-800",
                            isSelected && "font-bold"
                          )}
                        >
                          {vehicle.modelo}
                        </h3>
                        <p className="text-xs text-gray-600 mt-1 font-mono">
                          {vehicle.placa}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant={
                            vehicle.status === "Disponível" ? "success" : "secondary"
                          }
                          className={cn(
                            "text-xs font-semibold",
                            getStatusBadgeClass(vehicle.status),
                            isSelected && vehicle.status !== "Disponível" && "font-bold"
                          )}
                        >
                          {vehicle.status}
                        </Badge>
                      </div>
                    </div>

                    {/* Vehicle info */}
                    <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                      <div>
                        <span className="font-medium">Montadora:</span>
                        <p>
                          {String(
                            (vehicle as { montadora?: string }).montadora ?? "-"
                          )}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium">Chassi:</span>
                        <p className="font-mono text-xs">{vehicle.chassi}</p>
                      </div>
                      <div>
                        <span className="font-medium">Status IPVA:</span>
                        <div>
                          <Badge
                            className={cn(
                              "text-xs font-semibold mt-1",
                              getIpvaBadgeClass(vehicle.status_ipva)
                            )}
                          >
                            {String(vehicle.status_ipva || "-")}
                          </Badge>
                        </div>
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
                  <TableHead className="rounded-l-lg bg-gray-100 text-gray-600 font-semibold px-3 text-sm min-w-[150px]">
                    Modelo
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    Montadora
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    Placa
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[140px]">
                    Chassi
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    Status
                  </TableHead>
                  <TableHead className="rounded-r-lg bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    IPVA
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.map((vehicle, index) => {
                  const itemId = vehicle.id ?? index; // Fallback to index if id is undefined
                  const isSelected = isMultiSelectMode
                    ? selectedItems.has(itemId)
                    : selectedIndex === itemId;
                  return (
                    <TableRow
                      key={itemId}
                      className={cn(
                        "border-b-0 cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50",
                        vehicle.status === "Em Manutenção" && "opacity-50",
                        isSelected && "bg-red-50/50"
                      )}
                      onClick={() => {
                        console.log("Desktop row clicked, index:", index, "id:", vehicle.id); // Debug log
                        onRowClick(index); // Revert to index for compatibility
                      }}
                    >
                      <TableCell
                        className={cn(
                          "py-4 px-4 font-medium text-sm text-gray-800 transition-all rounded-l-lg",
                          isSelected && "font-bold border-y border-l border-red-500"
                        )}
                      >
                        {vehicle.modelo}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {String(
                          (vehicle as { montadora?: string }).montadora ?? "-"
                        )}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600 font-mono",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {vehicle.placa}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600 font-mono",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {vehicle.chassi}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        <Badge
                          variant={
                            vehicle.status === "Disponível" ? "success" : "secondary"
                          }
                          className={cn(
                            "text-xs font-semibold",
                            getStatusBadgeClass(vehicle.status),
                            isSelected &&
                              vehicle.status !== "Disponível" &&
                              "font-bold"
                          )}
                        >
                          {vehicle.status}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm rounded-r-lg",
                          isSelected && "border-y border-r border-red-500"
                        )}
                      >
                        <Badge
                          className={cn(
                            "text-xs font-semibold",
                            getIpvaBadgeClass(vehicle.status_ipva)
                          )}
                        >
                          {String(vehicle.status_ipva || "-")}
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