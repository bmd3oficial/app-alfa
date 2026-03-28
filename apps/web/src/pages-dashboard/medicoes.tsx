"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Plus,
  Users,
  Trash2,
  Calendar,
  Filter,
  Download,
  Search,
  Bell,
  FileText,
  MoreHorizontal,
  Pencil,
} from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import AdicionarMedicaoModal from "@/components/medicoes/adicionar-medicao-modal";
import MedicaoDetalhes from "@/components/medicoes/medicao-detalhes";
import { measurementService, type Measurement } from "@/lib/medicoes";
import { type Contract } from "@/lib/contracts";
import { toast } from "sonner";
import FiltroDataDropdown, {
  getDateRange,
} from "@/components/financeiro/filtro-data";
import { exportToPDF } from "@/lib/pdf-export";
import { exportToExcel } from "@/lib/excel-export";
import FiltroMedicao from "@/components/medicoes/filtro-medicao"; 

export default function MedicoesPage() {
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [date, setDate] = useState<Date>(new Date()); // Default to current month
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  const [showFiltroMedicao, setShowFiltroMedicao] = useState(false);

  const [advancedFilters, setAdvancedFilters] = useState({
    client: "",
    status: "",
    driver: "",
    startDate: "",
    endDate: "",
  });

  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMeasurement, setEditingMeasurement] =
    useState<Measurement | null>(null);

  // Estados para o filtro de data rápido (dropdown de períodos)
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [currentDateFilter, setCurrentDateFilter] = useState<{
    start: Date | null;
    end: Date | null;
  }>({ start: null, end: null });

  // Estados de paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);
  const [totalItems, setTotalItems] = useState(0);

  // Ref para controlar requisições em andamento
  const loadingRef = useState(false);
  const abortControllerRef = useState<AbortController | null>(null);

  // Carregar dados iniciais
  useEffect(() => {
    loadMeasurements();
  }, []);

  // Recarrega quando o filtro de período rápido mudar
  useEffect(() => {
    if (currentDateFilter.start && currentDateFilter.end) {
      const timeoutId = setTimeout(() => {
        loadMeasurements();
      }, 300); // Debounce de 300ms

      return () => clearTimeout(timeoutId);
    }
  }, [currentDateFilter.start?.getTime(), currentDateFilter.end?.getTime()]);

  // Recarrega quando os filtros avançados do FiltroMedicao mudarem (apenas quando o filtro estiver aberto)
  useEffect(() => {
    if (showFiltroMedicao) {
      const timeoutId = setTimeout(() => {
        loadMeasurements();
      }, 300); // Debounce de 300ms

      return () => clearTimeout(timeoutId);
    }
  }, [
    startDate,
    endDate,
    advancedFilters.client,
    advancedFilters.driver,
    advancedFilters.status,
    showFiltroMedicao,
  ]);

  const loadMeasurements = async () => {
    try {
      setLoading(true);
      const filters: any = {
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
      };

      if (currentDateFilter.start && currentDateFilter.end) {
        filters.startDate = format(currentDateFilter.start, "yyyy-MM-dd");
        filters.endDate = format(currentDateFilter.end, "yyyy-MM-dd");
      } else if (!showFiltroMedicao && date) {
        const year = date.getFullYear();
        const month = date.getMonth(); // 0-based
        const startOfMonth = new Date(year, month, 1);
        const endOfMonth = new Date(year, month + 1, 0);

        filters.startDate = format(startOfMonth, "yyyy-MM-dd");
        filters.endDate = format(endOfMonth, "yyyy-MM-dd");
      }

      if (showFiltroMedicao) {
        if (advancedFilters.client && advancedFilters.client.trim()) {
          filters.client = advancedFilters.client.trim();
        }
        if (advancedFilters.driver && advancedFilters.driver.trim()) {
          filters.driver = advancedFilters.driver.trim();
        }
        if (advancedFilters.status && advancedFilters.status.trim()) {
          filters.status = advancedFilters.status.trim();
        }
        if (startDate) {
          filters.startDate = format(startDate, "yyyy-MM-dd");
        }
        if (endDate) {
          filters.endDate = format(endDate, "yyyy-MM-dd");
        }
      }

      const data = await measurementService.getMeasurements(filters);
      setMeasurements(data || []);
      setTotalItems(data?.length || 0);
    } catch (error: any) {
      console.error("Erro ao carregar medições:", error);
      const errorMsg = error?.userMessage || error?.message || "Erro ao carregar medições";
      toast.error(errorMsg);
      setMeasurements([]);
    } finally {
      setLoading(false);
    }
  };

  // Filtro de período rápido (ex.: Hoje, Últimos 7 dias...)
  const handleDateFilterChange = (filters: { periodo?: string }) => {
    if (filters.periodo) {
      const dateRange = getDateRange(filters.periodo);

      // Comparar timestamps para evitar loops desnecessários
      const currentStartTime = currentDateFilter.start?.getTime();
      const currentEndTime = currentDateFilter.end?.getTime();
      const newStartTime = dateRange.start?.getTime();
      const newEndTime = dateRange.end?.getTime();

      if (currentStartTime !== newStartTime || currentEndTime !== newEndTime) {
        setCurrentDateFilter(dateRange);
      }
    }
  };

  // Recebe mudanças vindas do componente FiltroMedicao
  const handleFiltroMedicaoChange = (filters: any) => {
    if (typeof filters.cliente !== "undefined") {
      setAdvancedFilters((prev) => ({ ...prev, client: filters.cliente || "" }));
    }
    if (typeof filters.motorista !== "undefined") {
      setAdvancedFilters((prev) => ({ ...prev, driver: filters.motorista || "" }));
    }
    if (typeof filters.status !== "undefined") {
      setAdvancedFilters((prev) => ({ ...prev, status: filters.status || "" }));
    }
    if (typeof filters.dataInicio !== "undefined") {
      const sd = filters.dataInicio ? new Date(filters.dataInicio) : undefined;
      setStartDate(sd);
      setAdvancedFilters((prev) => ({
        ...prev,
        startDate: sd ? format(sd, "dd/MM/yyyy") : "",
      }));
    }
    if (typeof filters.dataFim !== "undefined") {
      const ed = filters.dataFim ? new Date(filters.dataFim) : undefined;
      setEndDate(ed);
      setAdvancedFilters((prev) => ({
        ...prev,
        endDate: ed ? format(ed, "dd/MM/yyyy") : "",
      }));
    }

    // Recarrega imediatamente com os novos filtros
    loadMeasurements();
  };

  // Lista já filtrada (busca e período rápido)
  const filteredMeasurements = useMemo(() => {
    let filtered = measurements;

    // Texto da busca
    if (searchTerm && searchTerm.trim() !== "") {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = filtered.filter((measurement) => {
        if (!measurement) return false;

        const client = (measurement.client || "").toLowerCase();
        const contractDate = (measurement.contractDate || "").toLowerCase();
        const ticket = (measurement.ticket || "").toLowerCase();

        return (
          client.includes(searchLower) ||
          contractDate.includes(searchLower) ||
          ticket.includes(searchLower)
        );
      });
    }

    // NOTA: A filtragem por data é feita pela API (ver loadMeasurements)
    // Removido filtro duplicado que causava exclusão indevida de medições
    // (o campo measurementDate não existe na interface Measurement)

    return filtered;
  }, [searchTerm, measurements]);

  // Prepara dados da medição selecionada
  const selectedMeasurementData = useMemo(() => {
    if (selectedIndex !== null && filteredMeasurements[selectedIndex]) {
      return filteredMeasurements[selectedIndex];
    }
    return null;
  }, [selectedIndex, filteredMeasurements]);

  const handleMeasurementSelect = (index: number) => {
    // Toggle: se clicar no mesmo item, fecha o painel
    if (selectedIndex === index) {
      setSelectedIndex(null);
    } else {
      setSelectedIndex(index);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedMeasurementData) {
      try {
        await measurementService.deleteMeasurement(selectedMeasurementData.id);
        toast.success("Medição deletada com sucesso");
        setMeasurements((prev) =>
          prev.filter((m) => m.id !== selectedMeasurementData.id)
        );
        setSelectedIndex(null);
      } catch (error) {
        console.error("Erro ao deletar medição:", error);
        toast.error("Erro ao deletar medição");
      }
    }
  };

  const handleAddMeasurement = () => {
    setShowAddModal(true);
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
  };

  const handleAddSuccess = () => {
    loadMeasurements();
    setShowAddModal(false);
  };

  const handleEditMeasurement = () => {
    if (selectedMeasurementData) {
      setEditingMeasurement(selectedMeasurementData);
      setShowEditModal(true);
      setSelectedIndex(null); // Fecha o painel ao abrir modal de edição
    }
  };
  const parseCurrency = (value: string | number | undefined | null): number => {
    if (typeof value === "number") return value;
    if (typeof value !== "string" || !value) return 0;

    // Remove símbolos de moeda e espaços, mantém apenas números, vírgula e ponto
    let cleanedValue = value.replace(/[^\d,.-]/g, "");

    // Detecta formato: se tem vírgula E ponto, é formato pt-BR (1.234,56)
    // Se tem apenas ponto, é formato americano (1234.56)
    // Se tem apenas vírgula, é formato pt-BR sem milhares (1234,56)
    const hasComma = cleanedValue.includes(',');
    const hasDot = cleanedValue.includes('.');

    if (hasComma && hasDot) {
      // Formato pt-BR: 1.234,56 → remover pontos, trocar vírgula por ponto
      cleanedValue = cleanedValue.replace(/\./g, '').replace(',', '.');
    } else if (hasComma) {
      // Apenas vírgula: 1234,56 → trocar vírgula por ponto
      cleanedValue = cleanedValue.replace(',', '.');
    }
    // Se apenas ponto: 1234.56 → manter como está

    const number = parseFloat(cleanedValue);
    return isNaN(number) ? 0 : number;
  };
  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setEditingMeasurement(null);
  };

  const handleEditSuccess = () => {
    loadMeasurements();
    setShowEditModal(false);
    setEditingMeasurement(null);
    setSelectedIndex(null);
    toast.success("Medição atualizada com sucesso!");
  };

  // Inline action handlers
  const handleEditSingle = (measurementId: number) => {
    const measurement = measurements.find((m) => m.id === measurementId);
    if (measurement) {
      setEditingMeasurement(measurement);
      setShowEditModal(true);
    } else {
      toast.error("Medição não encontrada");
    }
  };

  const handleDeleteSingle = async (measurementId: number) => {
    if (confirm('Tem certeza que deseja apagar esta medição? Esta ação não pode ser desfeita.')) {
      try {
        await measurementService.deleteMeasurement(measurementId);
        toast.success('Medição apagada com sucesso!');
        loadMeasurements();
      } catch (error: unknown) {
        console.error('Erro ao apagar:', error);
        toast.error('Erro ao apagar. Tente novamente.');
      }
    }
  };

  // Usa filteredMeasurements para consistência com a tabela
  const totalMedicoes = filteredMeasurements?.length || 0;

  const valorAPagar =
    filteredMeasurements?.reduce((acc, measurement) => {
      if (!measurement || !measurement.amountToPay) return acc;
      const value = parseFloat(
        String(measurement.amountToPay)
          .replace(/[^0-9.,]/g, "")
          .replace(",", ".")
          .trim()
      );
      return acc + (isNaN(value) ? 0 : value);
    }, 0) || 0;

  const issTotal =
    filteredMeasurements?.reduce((acc, measurement) => {
      if (!measurement || !measurement.iss) return acc;
      const value = parseFloat(
        String(measurement.iss)
          .replace(/[^0-9.,]/g, "")
          .replace(",", ".")
          .trim()
      );
      return acc + (isNaN(value) ? 0 : value);
    }, 0) || 0;

  const handleExport = () => {
    const rows = filteredMeasurements.map((m) => {
      const parseCurrencyLocal = (val: any) => {
        if (typeof val === "number") return val;
        if (!val) return 0;
        const cleaned = String(val).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
        const num = parseFloat(cleaned);
        return isNaN(num) ? 0 : num;
      };

      const finalDispValue = parseCurrencyLocal(m.finalDisp);
      const netWeightValue = parseCurrencyLocal(m.netWeight);
      const amountValue = parseCurrencyLocal(m.amountToPay);

      const aliquot = parseFloat(String(m.aliquot).replace(",", "."));
      const issValue = parseCurrencyLocal(m.iss);

      return {
        cliente: m.contract?.client?.razao_social || m.client || "",
        data: m.measurementDate
          ? format(new Date(m.measurementDate + 'T00:00:00'), "dd/MM/yy")
          : m.contractDate
          ? format(new Date(m.contractDate + 'T00:00:00'), "dd/MM/yy")
          : "",
        ticket: m.ticket || "",
        peso: m.netWeight || "",
        final_disp: amountValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
        valor: finalDispValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
        aliquota: m.aliquot || "",
        iss: issValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
        custo_viagem: parseCurrencyLocal(m.custoViagem).toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
        motorista: m.driver || "",
        placa: m.plate || "",
        status: m.status || "",
      };
    });

    exportToPDF({
      title: "Medições",
      columns: [
        { header: "Cliente", key: "cliente" },
        { header: "Data", key: "data" },
        { header: "Ticket", key: "ticket" },
        { header: "Peso", key: "peso" },
        { header: "Final Disp.", key: "final_disp" },
        { header: "Valor", key: "valor" },
        { header: "Alíquota", key: "aliquota" },
        { header: "ISS", key: "iss" },
        { header: "C. Viagem", key: "custo_viagem" },
        { header: "Motorista", key: "motorista" },
        { header: "Placa", key: "placa" },
        { header: "Status", key: "status" },
      ],
      rows,
      filename: "medicoes.pdf",
    });
  };

  const handleExportExcel = () => {
    try {
      const rows = filteredMeasurements.map((m) => {
        const parseCurrencyLocal = (val: any) => {
          if (typeof val === "number") return val;
          if (!val) return 0;
          const cleaned = String(val).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
          const num = parseFloat(cleaned);
          return isNaN(num) ? 0 : num;
        };

        const finalDispValue = parseCurrencyLocal(m.finalDisp);
        const netWeightValue = parseCurrencyLocal(m.netWeight);
        const amountValue = parseCurrencyLocal(m.amountToPay);

        const aliquot = parseFloat(String(m.aliquot).replace(",", "."));
        const issValue = parseCurrencyLocal(m.iss);

        return {
          cliente: m.contract?.client?.razao_social || m.client || "",
          data: m.measurementDate
            ? format(new Date(m.measurementDate + 'T00:00:00'), "dd/MM/yyyy")
            : m.contractDate
            ? format(new Date(m.contractDate + 'T00:00:00'), "dd/MM/yyyy")
            : "",
          ticket: m.ticket || "",
          peso: m.netWeight || "",
          final_disp: `R$ ${amountValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
          valor: `R$ ${finalDispValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
          aliquota: m.aliquot || "",
          iss: `R$ ${issValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
          custo_viagem: `R$ ${parseCurrencyLocal(m.custoViagem).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
          motorista: m.driver || "",
          placa: m.plate || "",
          status: m.status || "",
        };
      });

      exportToExcel({
        title: "Medições",
        columns: [
          { header: "Cliente", key: "cliente" },
          { header: "Data", key: "data" },
          { header: "Ticket", key: "ticket" },
          { header: "Peso (t)", key: "peso" },
          { header: "Final Disp.", key: "final_disp" },
          { header: "Valor", key: "valor" },
          { header: "Alíquota (%)", key: "aliquota" },
          { header: "ISS", key: "iss" },
          { header: "Custo Viagem", key: "custo_viagem" },
          { header: "Motorista", key: "motorista" },
          { header: "Placa", key: "placa" },
          { header: "Status", key: "status" },
        ],
        rows,
        filename: "medicoes.xlsx",
      });
      toast.success('Medições exportadas para Excel com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar para Excel:', error);
      toast.error('Erro ao exportar medições para Excel.');
    }
  };

  const irTotal =
    filteredMeasurements?.reduce((acc, measurement) => {
      if (!measurement || !measurement.ir) return acc;
      const value = parseFloat(
        String(measurement.ir)
          .replace(/[^0-9.,]/g, "")
          .replace(",", ".")
          .trim()
      );
      return acc + (isNaN(value) ? 0 : value);
    }, 0) || 0;

  const toggleAdvancedFilters = () => {
    setShowFiltroMedicao(!showFiltroMedicao);
  };

  return (
    <div className="flex-1 p-4 sm:p-6 md:p-8 flex flex-col gap-4 font-poppins min-h-screen bg-[#1E252B]">
      {/* Header */}
      <div className="mb-6 relative">
        <h2 className="text-2xl font-bold text-white">Medições</h2>
        <p className="text-gray-300 text-sm mt-1">
          Gerencie as medições de contratos
        </p>

      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
            <div>
              <div className="text-xs text-gray-600">Total de medições</div>
              <div className="text-base sm:text-xl font-semibold text-red-500">
                {totalMedicoes}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <div>
              <div className="text-xs text-gray-600">Total Peso (Ton)</div>
              <div className="text-base sm:text-xl font-semibold text-green-500">
                {valorAPagar.toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                })}{" "}
                t
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
            <div>
              <div className="text-xs text-gray-600">Total Km Rodado</div>
              <div className="text-base sm:text-xl font-semibold text-gray-500">
                {issTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <motion.div
        className="w-full flex flex-col xl:flex-row items-start xl:items-center bg-white p-4 rounded-[16px] gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* First Row - Action Buttons and Search */}
        <div className="flex items-center flex-wrap justify-start gap-2">
          {/* <Button
            className="bg-[#FD0544] hover:bg-[#E0043A] text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm"
            onClick={handleAddMeasurement}
          >
            <span className="text-base">+</span>
            <span>Adicionar</span>
          </Button> */}
          <Button
            variant="ghost"
            className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center text-sm"
            onClick={handleEditMeasurement}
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
            <span className="font-normal">Editar</span>
          </Button>
          <Button
            variant="ghost"
            className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center text-sm"
            onClick={handleDeleteSelected}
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
            <span className="font-normal">Deletar</span>
          </Button>

          {/* Filtro de Data - Substituindo o calendário */}
          <FiltroDataDropdown
            onFilterChange={handleDateFilterChange}
            className="inline-flex"
            isOpen={isDateFilterOpen}
            onToggle={() => setIsDateFilterOpen(!isDateFilterOpen)}
          />

          <Button
            variant="ghost"
            className={`group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center text-sm transition-all duration-200 ${
              showFiltroMedicao ? "bg-gray-50" : ""
            }`}
            onClick={toggleAdvancedFilters}
          >
            <Filter
              className={`w-4 h-4 transition-all duration-300 ${
                showFiltroMedicao ? "rotate-180" : ""
              }`}
            />
            <span className="font-normal">Filtros avançados</span>
          </Button>
          <Button
            variant="ghost"
            className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center text-sm"
            onClick={handleExport}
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
            <span className="font-normal">Exportar PDF</span>
          </Button>
          <Button
            variant="ghost"
            className="group p-2 gap-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#374151] hover:cursor-pointer flex items-center text-sm"
            onClick={handleExportExcel}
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
            <span className="font-normal">Exportar Excel</span>
          </Button>
        </div>

        <div className="h-px w-full bg-[#E8ECEF] xl:h-6 xl:w-px"></div>

        <div className="relative w-full flex-1">
          <Input
            type="search"
            placeholder="Digite sua busca"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-10 text-[#5E5B5B] border-none text-sm"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-[#485B6B]" />
        </div>
      </motion.div>

      {/* Filtro de Medição - aparece ao clicar */}
      <AnimatePresence>
        {showFiltroMedicao && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full"
          >
            <FiltroMedicao
              onFilterChange={handleFiltroMedicaoChange}
              className="mt-4"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid Container: Table + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full">
        {/* Tabela/Cards - Ocupa 3/5 quando sidebar aberto, 5/5 quando fechado */}
        <div className={
          selectedIndex !== null && isDesktop
            ? "lg:col-span-3 h-full flex flex-col"
            : "lg:col-span-5 h-full flex flex-col"
        }>
          <AnimatePresence mode="wait">
            <motion.div
              key="medicoes"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full flex flex-col"
            >
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Carregando medições...</div>
                </div>
              ) : (
                <>
                  {/* Mobile view - Card layout */}
                  <div className="block lg:hidden">
                {filteredMeasurements.map((measurement, index) => (
                  <div
                    key={measurement.id}
                    className={`p-4 border-b border-gray-200 cursor-pointer transition-all duration-200 ${
                      selectedIndex === index
                        ? "bg-red-50/50"
                        : "hover:bg-gray-50"
                    }`}
                    onClick={() => handleMeasurementSelect(index)}
                  >
                    <div className="space-y-3">
                      {/* Header with client and status */}
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3
                            className={`font-medium text-sm text-gray-800 ${
                              selectedIndex === index &&
                              "font-bold"
                            }`}
                          >
                            {measurement.contract?.client?.razao_social ||
                              measurement.client}
                          </h3>
                          <p className="text-xs text-gray-600 mt-1 font-mono">
                            {measurement.ticket}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-green-600 font-medium bg-green-50 px-2 py-1 rounded">
                            {measurement.finalDisp
                              ? (typeof measurement.finalDisp === 'string' && measurement.finalDisp.includes("R$"))
                                ? measurement.finalDisp
                                : `R$ ${Number(
                                    String(measurement.finalDisp)
                                      .replace(/[^\d.,]/g, "")
                                      .replace(",", ".")
                                  )
                                    .toLocaleString("pt-BR", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                    .replace(".", ",")}`
                              : "R$ 0,00"}
                          </span>
                        </div>
                      </div>

                      {/* Measurement info */}
                      <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                        <div>
                          <span className="font-medium">
                            Data Contrato:
                          </span>
                          <p>{measurement.contractDate}</p>
                        </div>
                        <div>
                          <span className="font-medium">
                            Peso Líquido:
                          </span>
                          <p>{measurement.netWeight}</p>
                        </div>
                        <div>
                          <span className="font-medium">Motorista:</span>
                          <p>{measurement.driver}</p>
                        </div>
                        <div>
                          <span className="font-medium">Placa:</span>
                          <p className="font-mono">{measurement.plate}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop view - Table layout */}
              <div className="hidden lg:block">
                <div className="rounded-2xl border-none bg-white shadow-none">
                  <div className="p-2">
                    <div className="grid grid-cols-[repeat(12,1fr)] gap-2 px-4 py-3 bg-gray-100 rounded-lg mb-2">
                      <div className="text-gray-600 font-semibold text-sm text-center">Cliente</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">Data</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">Ticket</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">Peso</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">Final Disp.</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">Valor</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">Alíquota</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">ISS</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">C. Viagem</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">Motorista</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">Placa</div>
                      <div className="text-gray-600 font-semibold text-sm text-center">Status</div>
                    </div>

                    {filteredMeasurements.length === 0 ? (
                      <div className="text-center py-8 text-gray-500 text-sm">
                        Nenhuma medição encontrada
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {filteredMeasurements.map((measurement, index) => {
                          const isSelected = selectedIndex === index;
                          const finalDispValue = parseCurrency(measurement.finalDisp);
                          const netWeightValue = parseCurrency(measurement.netWeight);

                          // Usar o valor que vem do backend (amount_to_pay) em vez de calcular
                          const amountValue = parseCurrency(measurement.amountToPay);
                          const safeAmount = isNaN(amountValue) ? 0 : amountValue;

                          return (
                            <div
                              key={measurement.id}
                              className={`grid grid-cols-[repeat(12,1fr)] gap-2 p-4 rounded-lg cursor-pointer transition-colors duration-200 ease-in-out hover:bg-gray-50 ${
                                isSelected && "bg-red-50/50 border border-red-500"
                              }`}
                              onClick={() => handleMeasurementSelect(index)}
                            >
                              <div className="flex items-center">
                                <div className="font-medium text-sm text-gray-900 truncate" title={
                                  measurement.contract?.client?.razao_social || measurement.client
                                }>
                                  {measurement.contract?.client?.razao_social || measurement.client}
                                </div>
                              </div>
                              
                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900">
                                  {measurement.measurementDate
                                    ? format(new Date(measurement.measurementDate + 'T00:00:00'), "dd/MM/yy")
                                    : measurement.contractDate
                                    ? format(new Date(measurement.contractDate + 'T00:00:00'), "dd/MM/yy")
                                    : ""}
                                </span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900">{measurement.ticket}</span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900">{measurement.netWeight}</span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-green-600 font-medium bg-green-50 px-2 py-1 rounded">
                                  {safeAmount.toLocaleString("pt-BR", {
                                    style: "currency",
                                    currency: "BRL",
                                  })}
                                </span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900">
                                  {measurement.finalDisp && !isNaN(parseCurrency(measurement.finalDisp))
                                    ? `R$ ${parseCurrency(measurement.finalDisp).toLocaleString("pt-BR", {
                                    minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })}`
                                    : "R$ 0,00"}
                                </span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900">{measurement.aliquot}</span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900">
                                  {(() => {
                                    const issValue = parseCurrency(measurement.iss);
                                    const safeIss = isNaN(issValue) ? 0 : issValue;
                                    return safeIss.toLocaleString("pt-BR", {
                                      style: "currency",
                                      currency: "BRL",
                                    });
                                  })()}
                                </span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900">
          {measurement.custoViagem && !isNaN(parseCurrency(measurement.custoViagem))
            ? `R$ ${parseCurrency(measurement.custoViagem).toLocaleString("pt-BR", {
                                    minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`
            : "R$ 0,00"}
                                </span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900 truncate">
                                  {measurement.driver}
                                </span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900 font-mono">
                                  {measurement.plate}
                                </span>
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-xs text-gray-900">{measurement.status}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
        </div>

        {/* Desktop Sidebar - 2/5 width */}
        {selectedIndex !== null && isDesktop && selectedMeasurementData && (
          <Card className="lg:col-span-2 h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-hidden">
            <CardContent className="h-full overflow-y-auto p-0">
              <MedicaoDetalhes
                measurement={selectedMeasurementData}
                onEdit={handleEditMeasurement}
                onDelete={handleDeleteSelected}
              />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Mobile Drawer - Bottom Sheet */}
      {selectedIndex !== null && !isDesktop && selectedMeasurementData && (
        <Drawer open={true} onOpenChange={() => setSelectedIndex(null)}>
          <DrawerContent className="h-[95%]">
            <div className="overflow-y-auto h-full">
              <MedicaoDetalhes
                measurement={selectedMeasurementData}
                onEdit={handleEditMeasurement}
                onDelete={handleDeleteSelected}
              />
            </div>
          </DrawerContent>
        </Drawer>
      )}

      {/* Modal de Adicionar Medição */}
      <AdicionarMedicaoModal
        isOpen={showAddModal}
        onClose={handleCloseAddModal}
        onSuccess={handleAddSuccess}
      />

      {/* Modal de Editar Medição */}
      <AdicionarMedicaoModal
        isOpen={showEditModal}
        onClose={handleCloseEditModal}
        onSuccess={handleEditSuccess}
        editingMeasurement={editingMeasurement}
      />
    </div>
  );
}
