"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X } from "lucide-react";

interface FiltroMedicaoProps {
  onFilterChange?: (filters: FilterOptions) => void;
  className?: string;
}

interface FilterOptions {
  cliente?: string;
  motorista?: string;
  placa?: string;     // << adicionado
  status?: string;
  dataInicio?: string;
  dataFim?: string;
}

export default function FiltroMedicao({
  onFilterChange,
  className,
}: FiltroMedicaoProps) {
  const [filters, setFilters] = useState<FilterOptions>({
    cliente: "",
    motorista: "",
    placa: "",       // << adicionado
    status: "",
    dataInicio: "",
    dataFim: "",
  });

  const [searchTerm, setSearchTerm] = useState("");

  const handleFilterChange = (key: keyof FilterOptions, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange?.(newFilters);
  };

  const clearFilters = () => {
    const clearedFilters: FilterOptions = {
      cliente: "",
      motorista: "",
      placa: "",     // << adicionado
      status: "",
      dataInicio: "",
      dataFim: "",
    };
    setFilters(clearedFilters);
    setSearchTerm("");
    onFilterChange?.(clearedFilters);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    handleFilterChange("cliente", value);
  };

  // Contagem de filtros ativos
  const totalFilters = Object.values(filters).filter((v) => v !== "").length;

  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-6 shadow-lg ${className}`}>
      {/* Cabeçalho */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900">
          Filtros Avançados de Medições
        </h3>
        {totalFilters > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={clearFilters}
            className="text-red-600 border-red-300 hover:bg-red-50"
          >
            Limpar tudo ({totalFilters})
          </Button>
        )}
      </div>

      {/* Grid de filtros */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {/* Cliente */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Cliente
          </label>
          <Input
            type="text"
            placeholder="Buscar cliente..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full"
          />
        </div>

        {/* Motorista */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Motorista
          </label>
          <Input
            type="text"
            placeholder="Buscar motorista..."
            value={filters.motorista || ""}
            onChange={(e) => handleFilterChange("motorista", e.target.value)}
            className="w-full"
          />
        </div>

        {/* Placa  */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Placa
          </label>
          <Input
            type="text"
            placeholder="Ex.: ABC1D23 ou ABC-1234"
            value={filters.placa || ""}
            onChange={(e) => handleFilterChange("placa", e.target.value.toUpperCase())}
            className="w-full uppercase"
          />
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Status
          </label>
          <Select
            value={filters.status || ""}
            onValueChange={(value) =>
              handleFilterChange("status", value === "all" ? "" : value)
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecionar status..." />
            </SelectTrigger>
            <SelectContent>
              {/* Importante: não usar value="" */}
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="Em Aberto">Em Aberto</SelectItem>
              <SelectItem value="Pendente">Pendente</SelectItem>
              <SelectItem value="Em Andamento">Em Andamento</SelectItem>
              <SelectItem value="Concluído">Concluído</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Data Início */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Data Início
          </label>
          <Input
            type="date"
            value={filters.dataInicio || ""}
            onChange={(e) => handleFilterChange("dataInicio", e.target.value)}
            className="w-full"
          />
        </div>

        {/* Data Fim */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Data Fim
          </label>
          <Input
            type="date"
            value={filters.dataFim || ""}
            onChange={(e) => handleFilterChange("dataFim", e.target.value)}
            className="w-full"
          />
        </div>
      </div>

      {/* Resumo dos filtros ativos */}
      {totalFilters > 0 && (
        <div className="border-t pt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-3">
            Filtros Ativos:
          </h4>
          <div className="flex flex-wrap gap-2">
            {filters.cliente && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                Cliente: {filters.cliente}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-blue-900"
                  onClick={() => {
                    handleFilterChange("cliente", "");
                    setSearchTerm("");
                  }}
                />
              </span>
            )}
            {filters.motorista && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                Motorista: {filters.motorista}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-green-900"
                  onClick={() => handleFilterChange("motorista", "")}
                />
              </span>
            )}
            {filters.placa && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-100 text-indigo-800 text-sm rounded-full">
                Placa: {filters.placa}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-indigo-900"
                  onClick={() => handleFilterChange("placa", "")}
                />
              </span>
            )}
            {filters.status && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full">
                Status: {filters.status}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-purple-900"
                  onClick={() => handleFilterChange("status", "")}
                />
              </span>
            )}
            {(filters.dataInicio || filters.dataFim) && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-800 text-sm rounded-full">
                Período: {filters.dataInicio || "..."} - {filters.dataFim || "..."}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-orange-900"
                  onClick={() => {
                    handleFilterChange("dataInicio", "");
                    handleFilterChange("dataFim", "");
                  }}
                />
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
