"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X } from "lucide-react";

interface FiltroContasProps {
  onFilterChange?: (filters: FilterOptions) => void;
  className?: string;
}

interface FilterOptions {
  cliente?: string;
  situacao?: string;
  formaPagamento?: string;
  centroCusto?: string;
  dataInicio?: string;
  dataFim?: string;
}

const situacaoOptions = [
  { value: "Em Aberto", label: "Em Aberto" },
  { value: "Paga", label: "Paga" },
  { value: "Vencida", label: "Vencida" },
];

const formaPagamentoOptions = [
  { value: "PIX", label: "PIX" },
  { value: "Dinheiro", label: "Dinheiro" },
  { value: "Cartão de Crédito", label: "Cartão de Crédito" },
  { value: "Cartão de Débito", label: "Cartão de Débito" },
  { value: "Transferência", label: "Transferência" },
  { value: "Boleto", label: "Boleto" },
];

const centroCustoOptions = [
  { value: "Administrativo", label: "Administrativo" },
  { value: "Operacional", label: "Operacional" },
  { value: "Comercial", label: "Comercial" },
  { value: "Financeiro", label: "Financeiro" },
];

export default function FiltroContas({ onFilterChange, className }: FiltroContasProps) {
  const [filters, setFilters] = useState<FilterOptions>({
    cliente: "",
    situacao: "",
    formaPagamento: "",
    centroCusto: "",
    dataInicio: "",
    dataFim: "",
  });

  const [searchTerm, setSearchTerm] = useState('');

  const handleFilterChange = (key: keyof FilterOptions, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange?.(newFilters);
  };

  const clearFilters = () => {
    const clearedFilters = {
      cliente: "",
      situacao: "",
      formaPagamento: "",
      centroCusto: "",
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
    handleFilterChange('cliente', value);
  };

  // Get total filter count
  const totalFilters = Object.values(filters).filter(value => value !== "").length;

  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-6 shadow-lg ${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Filtros Avançados</h3>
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

      {/* Filters Grid */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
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

        {/* Situação */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Situação
          </label>
          <Select
            value={filters.situacao || undefined}
            onValueChange={(value) => handleFilterChange("situacao", value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              {situacaoOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Forma de Pagamento */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Forma de Pagamento
          </label>
          <Select
            value={filters.formaPagamento || undefined}
            onValueChange={(value) => handleFilterChange("formaPagamento", value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              {formaPagamentoOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Centro de Custo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Centro de Custo
          </label>
          <Select
            value={filters.centroCusto || undefined}
            onValueChange={(value) => handleFilterChange("centroCusto", value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              {centroCustoOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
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

      {/* Active Filters Summary */}
      {totalFilters > 0 && (
        <div className="border-t pt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Filtros Ativos:</h4>
          <div className="flex flex-wrap gap-2">
            {filters.cliente && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                Cliente: {filters.cliente}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-blue-900"
                  onClick={() => handleFilterChange("cliente", "")}
                />
              </span>
            )}
            {filters.situacao && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                Situação: {filters.situacao}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-green-900"
                  onClick={() => handleFilterChange("situacao", "")}
                />
              </span>
            )}
            {filters.formaPagamento && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full">
                Pagamento: {filters.formaPagamento}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-purple-900"
                  onClick={() => handleFilterChange("formaPagamento", "")}
                />
              </span>
            )}
            {filters.centroCusto && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-yellow-100 text-yellow-800 text-sm rounded-full">
                Centro: {filters.centroCusto}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-yellow-900"
                  onClick={() => handleFilterChange("centroCusto", "")}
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