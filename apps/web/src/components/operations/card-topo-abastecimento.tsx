"use client";

import React, {
    useState,
    useRef,
    useLayoutEffect,
    useCallback,
    useEffect,
} from "react";

import { CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Funnel, Search, X } from "lucide-react";
import { Switch } from "../ui/switch";
import { motion } from "framer-motion";

interface CardTopoProps {
    onCadastrarNovo: () => void;
    activeTab: "clientes" | "fornecedores" | "contratos" | "abastecimentos";
    onTabChange?: (tab: "clientes" | "fornecedores" | "contratos") => void;
    onEdit: () => void;
    isEditDisabled: boolean;
    onDeleteSelected?: () => void;
    onCancelMultiSelect?: () => void;
    isMultiSelectMode?: boolean;
    selectedCount?: number;
    onSearch?: (value: string) => void;
    showActive?: boolean;
    showInactive?: boolean;
    onFilterChange?: (showActive: boolean, showInactive: boolean) => void;
    onExport?: () => void;
    // Props específicos para abastecimentos (centro de custo)
    costCenters?: Array<{ id: number; nome: string }>;
    selectedCostCenterId?: number | null;
    onCostCenterChange?: (costCenterId: number | null) => void;
    // Props específicos para contratos
    clients?: Array<{ id: number; razao_social: string }>;
    selectedClientId?: number | null;
    clientSearchTerm?: string;
    isSearchingClients?: boolean;
    onClientSearchChange?: (term: string) => void;
    onSelectClient?: (
        client: { id: number; razao_social: string } | null
    ) => void;
}

export default function CardTopo({
    onCadastrarNovo,
    activeTab,
    onEdit,
    isEditDisabled,
    onDeleteSelected,
    onCancelMultiSelect,
    isMultiSelectMode = false,
    selectedCount = 0,
    onSearch,
    showActive = true,
    showInactive = true,
    onFilterChange,
    onExport,
    costCenters,
    selectedCostCenterId,
    onCostCenterChange,
    clients,
    selectedClientId,
    clientSearchTerm,
    isSearchingClients,
    onClientSearchChange,
    onSelectClient,
}: CardTopoProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterRef = useRef<HTMLDivElement>(null);

    const handleClearCostCenterFilter = () => {
        onCostCenterChange?.(null);
        setIsFilterOpen(false);
    };

    const handleCostCenterChange = (costCenterId: number | null) => {
        onCostCenterChange?.(costCenterId);
        setIsFilterOpen(false);
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
            },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: -20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.4,
            },
        },
    };

    const handleToggleFilter = () => {
        setIsFilterOpen(!isFilterOpen);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                filterRef.current &&
                !filterRef.current.contains(event.target as Node)
            ) {
                setIsFilterOpen(false);
            }
        };

        if (isFilterOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isFilterOpen]);

    // Se for a tab de abastecimentos
    const isSupplyTab = activeTab === "abastecimentos";

    return (
        <motion.div
            className="mb-5"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            <CardContent>
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    {/* Actions and Search */}
                    <motion.div
                        variants={containerVariants}
                        className="w-full flex flex-col xl:flex-row items-start xl:items-center bg-white p-4 rounded-[16px] gap-4"
                    >
                        <motion.div
                            variants={itemVariants}
                            className="flex items-center flex-wrap justify-start gap-2"
                        >
                            <Button
                                onClick={onCadastrarNovo}
                                className="bg-[#FD0544] hover:bg-[#E0043A] text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2"
                            >
                                <span className="text-lg">+</span>
                                <span>Adicionar</span>
                            </Button>
                            <Button
                                variant="ghost"
                                className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center"
                                onClick={onEdit}
                                disabled={isEditDisabled}
                            >
                                <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                    />
                                </svg>
                                <span className="font-normal text-sm">Editar</span>
                            </Button>
                            {isMultiSelectMode ? (
                                <>
                                    <Button
                                        variant="ghost"
                                        className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center"
                                        onClick={onDeleteSelected}
                                        disabled={selectedCount === 0}
                                    >
                                        <svg
                                            className="w-4 h-4"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                            />
                                        </svg>
                                        <span className="font-normal text-sm">
                                            Deletar ({selectedCount})
                                        </span>
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center"
                                        onClick={onCancelMultiSelect}
                                    >
                                        <svg
                                            className="w-4 h-4"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M6 18L18 6M6 6l12 12"
                                            />
                                        </svg>
                                        <span className="font-normal text-sm">Cancelar</span>
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    variant="ghost"
                                    className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center"
                                    onClick={onDeleteSelected}
                                >
                                    <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                        />
                                    </svg>
                                    <span className="font-normal text-sm">Deletar</span>
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center"
                                onClick={onExport}
                                disabled={!onExport}
                            >
                                <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                </svg>
                                <span className="font-normal text-sm">Exportar</span>
                            </Button>

                            {/* Filtro para abastecimentos - dropdown de centro de custo */}
                            {isSupplyTab && (
                                <div className="relative" ref={filterRef}>
                                    <Button
                                        variant="ghost"
                                        className={`group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center transition-all duration-200 ${isFilterOpen ? "bg-gray-50" : ""
                                            }`}
                                        onClick={handleToggleFilter}
                                    >
                                        <Funnel
                                            className={`w-4 h-4 transition-all duration-300 ${isFilterOpen ? "rotate-180" : ""
                                                }`}
                                        />
                                        <span className="font-normal text-sm whitespace-nowrap">
                                            Filtrar
                                        </span>
                                    </Button>

                                    {/* Dropdown de centro de custo - SEMPRE VISÍVEL */}
                                    <div
                                        className={`absolute top-full left-0 mt-2 z-50 transition-all duration-300 ease-out origin-top ${isFilterOpen
                                                ? "opacity-100 scale-100 translate-y-0"
                                                : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
                                            }`}
                                    >
                                        <div className="flex flex-col bg-white rounded-2xl border border-gray-200 p-4 gap-3 w-64 shadow-lg">
                                            <div className="text-sm flex justify-between items-center font-semibold text-black border-b border-gray-200 pb-2 mb-4">
                                                <span>Filtrar por Centro de Custo</span>
                                                {selectedCostCenterId && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="p-0 h-6 w-6"
                                                        onClick={handleClearCostCenterFilter}
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </Button>
                                                )}
                                            </div>

                                            {/* SEMPRE mostra o dropdown, mesmo sem centros de custo */}
                                            <select
                                                value={selectedCostCenterId || ""}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    handleCostCenterChange(value ? parseInt(value) : null);
                                                }}
                                                className="w-full p-2 border rounded-md text-sm mb-3"
                                                autoFocus
                                            >
                                                <option value="">Todos os centros de custo</option>
                                                {costCenters && costCenters.length > 0 ? (
                                                    costCenters.map((center) => (
                                                        <option key={center.id} value={center.id}>
                                                            {/* Verifique a estrutura correta do objeto CostCenter */}
                                                            {center.code && center.name ? `${center.code} - ${center.name}` : center.nome || `Centro ${center.id}`}
                                                        </option>
                                                    ))
                                                ) : (
                                                    <option value="" disabled>
                                                        Nenhum centro de custo disponível
                                                    </option>
                                                )}
                                            </select>

                                            {selectedCostCenterId && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="w-full flex items-center justify-center gap-2 text-xs"
                                                    onClick={handleClearCostCenterFilter}
                                                >
                                                    <X className="w-3 h-3" />
                                                    Limpar filtro
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Filtro para outras tabs (apenas se não for abastecimentos) */}
                            {!isSupplyTab && onFilterChange && (
                                <div className="relative" ref={filterRef}>
                                    <Button
                                        variant="ghost"
                                        className={`group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center transition-all duration-200 ${isFilterOpen ? "bg-gray-50" : ""
                                            }`}
                                        onClick={handleToggleFilter}
                                    >
                                        <Funnel
                                            className={`w-4 h-4 transition-all duration-300 ${isFilterOpen ? "rotate-180" : ""
                                                }`}
                                        />
                                        <span className="font-normal text-sm whitespace-nowrap">
                                            Filtrar
                                        </span>
                                    </Button>

                                    {/* Filter Dropdown padrão para outras tabs */}
                                    <div
                                        className={`absolute top-full left-0 mt-2 z-50 transition-all duration-300 ease-out origin-top ${isFilterOpen
                                                ? "opacity-100 scale-100 translate-y-0"
                                                : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
                                            }`}
                                    >
                                        <div className="flex flex-col bg-white rounded-2xl border border-gray-200 p-4 gap-3 w-64 shadow-lg">
                                            <div className="text-sm flex font-semibold text-black border-b border-gray-200 pb-2 mb-4">
                                                <span className="flex">Filtrar</span>
                                            </div>

                                            <div className="space-y-3">
                                                <div className="flex items-center gap-3">
                                                    <Switch
                                                        checked={showActive || true}
                                                        onCheckedChange={(checked) => onFilterChange?.(checked, showInactive || true)}
                                                    />
                                                    <label className="text-sm font-poppins text-gray-900">
                                                        Exibir apenas ativos
                                                    </label>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <Switch
                                                        checked={showInactive || true}
                                                        onCheckedChange={(checked) => onFilterChange?.(showActive || true, checked)}
                                                    />
                                                    <label className="text-sm font-poppins text-gray-900">
                                                        Exibir apenas inativos
                                                    </label>
                                                </div>

                                                {/* Filtro por cliente - apenas para contratos */}
                                                {activeTab === "contratos" && (
                                                    <div className="space-y-2 pt-2 border-t border-gray-200 relative">
                                                        <label className="text-sm font-poppins text-gray-900 font-semibold">
                                                            Filtrar por Cliente
                                                        </label>
                                                        <div className="relative">
                                                            <Input
                                                                placeholder="Digite para buscar..."
                                                                value={clientSearchTerm || ""}
                                                                onChange={(e) =>
                                                                    onClientSearchChange?.(e.target.value)
                                                                }
                                                                className="w-full text-sm"
                                                                autoComplete="off"
                                                            />
                                                            {isSearchingClients && (
                                                                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900"></div>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Resultados da Busca */}
                                                        {clients && clients.length > 0 && (
                                                            <div className="absolute top-full mt-1 w-full bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto z-10">
                                                                {clients.map((client) => (
                                                                    <div
                                                                        key={client.id}
                                                                        onClick={() => onSelectClient?.(client)}
                                                                        className="p-2 text-sm hover:bg-gray-100 cursor-pointer"
                                                                    >
                                                                        {client.razao_social}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}

                                                        {/* Botão de Limpar Filtro */}
                                                        {selectedClientId && (
                                                            <Button
                                                                variant="link"
                                                                size="sm"
                                                                className="p-0 h-auto text-xs text-red-500"
                                                                onClick={() => onSelectClient?.(null)}
                                                            >
                                                                Limpar filtro de cliente
                                                            </Button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                        <motion.div
                            variants={itemVariants}
                            className="h-px w-full bg-[#E8ECEF] xl:h-6 xl:w-px"
                        ></motion.div>
                        <motion.div
                            variants={itemVariants}
                            className="relative w-full flex-1"
                        >
                            <Input
                                type="search"
                                placeholder="Pesquisar nome, CNPJ..."
                                className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-10 text-[#5E5B5B] border-none"
                                onChange={(e) => onSearch?.(e.target.value)}
                            />
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#485B6B]" />
                        </motion.div>
                    </motion.div>
                </div>
            </CardContent>
        </motion.div>
    );
}