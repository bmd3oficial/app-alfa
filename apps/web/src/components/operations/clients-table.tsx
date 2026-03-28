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

interface Client {
  id: number; // novo campo para seleção
  name: string;
  contract: "Ativo" | "Inativo";
  state: string;
  cidade: string;
  cep: string;
  cnpj: string;
}

interface ClientsTableProps {
  clients: Client[];
  selectedIndex: number | null;
  onRowClick: (itemId: number) => void;
  isMultiSelectMode?: boolean;
  selectedItems?: Set<number>;
}

export default function ClientsTable({
  clients,
  selectedIndex,
  onRowClick,
  isMultiSelectMode = false,
  selectedItems = new Set(),
}: ClientsTableProps) {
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
            {clients.map((client, index) => {
              const itemId = client.id;
              const isSelected = isMultiSelectMode
                ? selectedItems.has(itemId)
                : selectedIndex === index;
              return (
                <div
                  key={itemId}
                  className={cn(
                    "p-4 border-b border-gray-200 cursor-pointer transition-all duration-200",
                    client.contract === "Inativo" && "opacity-50",
                    isSelected ? "bg-red-50/50" : "hover:bg-gray-50"
                  )}
                  onClick={() => onRowClick(itemId)}
                >
                  <div className="space-y-3">
                    {/* Header with name and contract status */}
                    <div className="flex justify-between items-start">
                      <div className="flex-1 min-w-0">
                        <h3
                          className={cn(
                            "font-medium text-sm text-gray-800 truncate",
                            isSelected && "font-bold"
                          )}
                        >
                          {client.name}
                        </h3>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant={
                            client.contract === "Ativo"
                              ? "success"
                              : "secondary"
                          }
                          className={cn(
                            "text-xs font-semibold",
                            client.contract === "Ativo"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-500",
                            isSelected &&
                              client.contract === "Inativo" &&
                              "font-bold"
                          )}
                        >
                          {client.contract}
                        </Badge>
                      </div>
                    </div>

                    {/* Client info */}
                    <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                      <div>
                        <span className="font-medium">Estado:</span>
                        <p>{client.state}</p>
                      </div>
                      <div>
                        <span className="font-medium">Cidade:</span>
                        <p>{client.cidade || "-"}</p>
                      </div>
                      <div>
                        <span className="font-medium">CEP:</span>
                        <p>{client.cep || "-"}</p>
                      </div>
                      <div>
                        <span className="font-medium">CNPJ:</span>
                        <p className="font-mono text-xs">{client.cnpj}</p>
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
                <TableRow className="border-none hover:bg-transparent ">
                  <TableHead className="rounded-l-lg bg-gray-100 text-gray-600 font-semibold px-3 text-sm min-w-[200px]">
                    Razão Social/Nome Fantasia
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[80px]">
                    Estado
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[120px]">
                    Cidade
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[100px]">
                    CEP
                  </TableHead>
                  <TableHead className="bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[100px]">
                    Status
                  </TableHead>
                  <TableHead className="rounded-r-lg bg-gray-100 text-gray-600 font-semibold text-sm text-center min-w-[150px]">
                    CNPJ
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((client, index) => {
                  const itemId = client.id;
                  const isSelected = isMultiSelectMode
                    ? selectedItems.has(itemId)
                    : selectedIndex === index;
                  return (
                    <TableRow
                      key={itemId}
                      className={cn(
                        "border-b-0 cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50",
                        "even:bg-gray-100",
                        client.contract === "Inativo" && "opacity-50",
                        isSelected && "bg-red-50/50"
                      )}
                      onClick={() => onRowClick(itemId)}
                    >
                      <TableCell
                        className={cn(
                          "py-4 px-4 font-medium text-sm text-gray-800 transition-all rounded-l-lg truncate",
                          isSelected &&
                            "font-bold border-y border-l border-red-500"
                        )}
                        style={{ maxWidth: 250 }} // Limite máximo para o nome
                      >
                        {client.name}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {client.state}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {client.cidade || "-"}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        {client.cep || "-"}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center",
                          isSelected && "border-y border-red-500"
                        )}
                      >
                        <Badge
                          variant={
                            client.contract === "Ativo"
                              ? "success"
                              : "secondary"
                          }
                          className={cn(
                            "text-xs font-semibold",
                            client.contract === "Ativo"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-500",
                            isSelected &&
                              client.contract === "Inativo" &&
                              "font-bold"
                          )}
                        >
                          {client.contract}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={cn(
                          "py-4 px-2 text-center text-sm text-gray-600 rounded-r-lg font-mono",
                          isSelected && "border-y border-r border-red-500"
                        )}
                      >
                        {client.cnpj}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {/* {!loading && totalItems > itemsPerPage && (
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
          />
        )} */}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
