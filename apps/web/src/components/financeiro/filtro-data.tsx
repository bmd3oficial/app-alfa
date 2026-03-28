"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { X, ChevronDown } from "lucide-react";

interface FiltroDataProps {
  onFilterChange?: (filters: FilterOptions) => void;
  className?: string;
  initialFilter?: FilterOptions;
  isOpen?: boolean;
  onToggle?: () => void;
  buttonText?: string;
}

interface FilterOptions {
  periodo?: string;
}

export const periodoOptions = [
  { value: "hoje", label: "Hoje" },
  { value: "esta-semana", label: "Esta semana" },
  { value: "mes-passado", label: "Mês passado" },
  { value: "este-mes", label: "Este mês" },
  { value: "proximo-mes", label: "Próximo mês" },
  { value: "todo-periodo", label: "Todo o período" },
];

// Função para obter o nome do mês atual em português
export const getCurrentMonthName = () => {
  const now = new Date();
  const monthNames = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];
  const currentMonth = monthNames[now.getMonth()];
  const currentYear = now.getFullYear();
  return `${currentMonth} ${currentYear}`;
};

// Função para obter as datas baseadas no filtro (exportada para ser acessível por outras páginas)
export const getDateRange = (periodo: string) => {
  const today = new Date();
  const startDate = new Date();
  const endDate = new Date();

  switch (periodo) {
    case "hoje":
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
      break;
    case "esta-semana": {
      const day = today.getDay();
      const diff = today.getDate() - day + (day === 0 ? -6 : 1);
      startDate.setDate(diff);
      startDate.setHours(0, 0, 0, 0);
      endDate.setDate(diff + 6);
      endDate.setHours(23, 59, 59, 999);
      break;
    }
    case "este-mes":
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
      endDate.setMonth(today.getMonth() + 1, 0);
      endDate.setHours(23, 59, 59, 999);
      break;
    case "mes-passado":
      startDate.setMonth(today.getMonth() - 1, 1);
      startDate.setHours(0, 0, 0, 0);
      endDate.setMonth(today.getMonth(), 0);
      endDate.setHours(23, 59, 59, 999);
      break;
    case "proximo-mes":
      startDate.setMonth(today.getMonth() + 1, 1);
      startDate.setHours(0, 0, 0, 0);
      endDate.setMonth(today.getMonth() + 2, 0);
      endDate.setHours(23, 59, 59, 999);
      break;
    case "todo-periodo":
    default:
      return { start: null as Date | null, end: null as Date | null };
  }

  return { start: startDate, end: endDate };
};

export default function FiltroDataDropdown({
  onFilterChange,
  className,
  initialFilter = { periodo: "este-mes" },
  isOpen = false,
  onToggle,
  buttonText = getCurrentMonthName(),
}: FiltroDataProps) {
  const [filters, setFilters] = useState<FilterOptions>(initialFilter);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Notificar o componente pai quando os filtros mudarem
  useEffect(() => {
    onFilterChange?.(filters);
  }, [filters, onFilterChange]);

  // Fechar dropdown quando clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isOpen &&
        dropdownRef.current &&
        buttonRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        onToggle?.();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onToggle]);

  // Fechar dropdown com ESC
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) {
        onToggle?.();
      }
    };

    document.addEventListener("keydown", handleEscapeKey);
    return () => {
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isOpen, onToggle]);

  const handleFilterChange = (value: string) => {
    setFilters((prev) => ({
      ...prev,
      periodo: value,
    }));
    // Fechar dropdown após seleção
    onToggle?.();
  };

  const handleClearFilters = () => {
    setFilters({ periodo: "este-mes" });
  };

  const hasActiveFilters = filters.periodo && filters.periodo !== "este-mes";

  // Obter texto do botão baseado no filtro ativo
  const getButtonText = () => {
    if (filters.periodo) {
      // Se for "este-mes", mostrar o nome do mês atual
      if (filters.periodo === "este-mes") {
        return getCurrentMonthName();
      }
      // Para outros períodos, usar o label da opção
      const option = periodoOptions.find((opt) => opt.value === filters.periodo);
      return option?.label || buttonText;
    }
    return buttonText;
  };

  return (
    <div className={`relative ${className}`}>
      {/* Botão do Dropdown */}
      <Button
        ref={buttonRef}
        variant="outline"
        className={`text-gray-600 border-gray-300 text-sm flex items-center gap-2 ${
          hasActiveFilters
            ? "bg-blue-50 border-blue-300 text-blue-600"
            : ""
        }`}
        onClick={onToggle}
      >
        <span className="hidden md:inline">{getButtonText()}</span>
        <span className="md:hidden">
          {hasActiveFilters 
            ? getButtonText().substring(0, 6) 
            : "Ago/25"}
        </span>
        <ChevronDown 
          className={`w-4 h-4 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`} 
        />
      </Button>

      {/* Dropdown Menu */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" />
          
          {/* Dropdown Content */}
          <div
            ref={dropdownRef}
            className="absolute top-full left-0 mt-2 bg-white rounded-lg shadow-lg border border-gray-200 p-4 w-64 z-50"
          >
            {/* Header com botão de limpar */}
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-600">Filtro de Data</h3>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  className="h-6 px-2 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-200"
                >
                  <X className="w-3 h-3 mr-1" />
                  Limpar
                </Button>
              )}
            </div>

            {/* Feedback da seleção atual */}
            {hasActiveFilters && (
              <div className="mb-3 p-2 bg-blue-50 rounded-md">
                <p className="text-xs text-blue-700">
                  Filtro ativo: {periodoOptions.find((opt) => opt.value === filters.periodo)?.label}
                </p>
              </div>
            )}

            {/* Lista Vertical de Opções */}
            <div className="space-y-1">
              {periodoOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleFilterChange(option.value)}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                    filters.periodo === option.value
                      ? "bg-blue-500 text-white shadow-md"
                      : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

