"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Users,
  Trash2,
  Calendar,
  Filter,
  Download,
  Search,
  FileText,
  Edit,
  Bell,
  TrendingUp,
  X,
} from "lucide-react";
import { financeiroService } from "@/lib/api";
import { toast } from "sonner";
import AdicionarTransacaoModal from "@/components/financeiro/adicionar-transacao-modal";
import FiltroContas from "@/components/financeiro/filtro-contas";
import FiltroDataDropdown, { getDateRange } from "@/components/financeiro/filtro-data";
import { exportToPDF } from "@/lib/pdf-export";

interface Account {
  id: number;
  transaction_type: string;
  description: string;
  amount: number;
  due_date: string;
  provider: string;
  account_type: string;
  status: string;
  created_at: string;
  original_data?: any; // Dados originais da API para preservar informações
}

interface FinancialSummary {
  total: string;
  vehicles: string;
  dueToday: string;
  toReceive: string;
  received: string;
}

const StatusBadge = ({ status }: { status: string }) => {
  const getStatusColor = (status: string) => {
    const normalizedStatus = status.toLowerCase().trim();
    
    switch (normalizedStatus) {
      case "paga":
      case "pago":
      case "paid":
      case "recebido":
        return "bg-green-100 text-green-800";
      case "em aberto":
      case "aberto":
      case "pending":
      case "pendente":
        return "bg-gray-100 text-gray-800";
      case "vencida":
      case "vencido":
      case "overdue":
        return "bg-red-100 text-red-800";
      default:
        console.log('⚠️ Status não reconhecido:', normalizedStatus);
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <span
      className={`inline-flex items-center text-xs px-2 py-1 rounded-md font-medium ${getStatusColor(status)}`}
    >
      {status}
    </span>
  );
};

export default function ContasReceberPage() {
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage] = useState(10);
  const [summary, setSummary] = useState<FinancialSummary>({
    total: "R$ 0,00",
    vehicles: "R$ 0,00",
    dueToday: "R$ 0,00",
    toReceive: "R$ 0,00",
    received: "R$ 0,00",
  });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState<any>({
    cliente: "",
    situacao: "",
    formaPagamento: "",
    centroCusto: "",
    dataInicio: "",
    dataFim: "",
    periodo: "", // Novo campo para período do filtro de data
  });

  // Função para obter o texto do botão de agosto baseado no filtro ativo
  const getDateButtonText = () => {
    if (activeFilters.periodo) {
      switch (activeFilters.periodo) {
        case "hoje":
          return "Hoje";
        case "esta-semana":
          return "Esta semana";
        case "este-mes":
          return "Este mês";
        case "mes-passado":
          return "Mês passado";
        case "proximo-mes":
          return "Próximo mês";
        case "todo-periodo":
          return "Todo período";
        default:
          return "Agosto de 2025";
      }
    }
    return "Agosto de 2025";
  };

  // Função para limpar todos os filtros
  const handleClearAllFilters = () => {
    setActiveFilters({
      cliente: "",
      situacao: "",
      formaPagamento: "",
      centroCusto: "",
      dataInicio: "",
      dataFim: "",
      periodo: "",
    });
    setSearchTerm("");
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
    toast.success("Filtros limpos!");
  };

  // Filtrar dados baseado nos filtros ativos
  const filteredAccounts = useMemo(() => {
    let filtered = [...accounts];

    // Filtro por busca
    if (searchTerm) {
      filtered = filtered.filter(account => 
        account.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        account.provider.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filtro por situação
    if (activeFilters.situacao) {
      filtered = filtered.filter(account => 
        account.status.toLowerCase() === activeFilters.situacao.toLowerCase()
      );
    }

    // Filtro por forma de pagamento (usando provider como proxy)
    if (activeFilters.formaPagamento) {
      filtered = filtered.filter(account => 
        account.provider.toLowerCase().includes(activeFilters.formaPagamento.toLowerCase())
      );
    }

    // Filtro por centro de custo (usando transaction_type como proxy)
    if (activeFilters.centroCusto) {
      filtered = filtered.filter(account => 
        account.transaction_type.toLowerCase().includes(activeFilters.centroCusto.toLowerCase())
      );
    }

    // Filtro por período (novo)
    if (activeFilters.periodo && activeFilters.periodo !== "todo-periodo") {
      const dateRange = getDateRange(activeFilters.periodo);
      if (dateRange.start && dateRange.end) {
        filtered = filtered.filter((account) => {
          const accountDate = new Date(account.due_date);
          return accountDate >= dateRange.start! && accountDate <= dateRange.end!;
        });
      }
    }

    // Filtro por data início (mantido para compatibilidade)
    if (activeFilters.dataInicio) {
      filtered = filtered.filter(account => 
        new Date(account.due_date) >= new Date(activeFilters.dataInicio)
      );
    }

    // Filtro por data fim (mantido para compatibilidade)
    if (activeFilters.dataFim) {
      filtered = filtered.filter(account => 
        new Date(account.due_date) <= new Date(activeFilters.dataFim)
      );
    }

    return filtered;
  }, [accounts, activeFilters, searchTerm]);

  // Calcular paginação baseada nos dados filtrados
  const paginatedAccounts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredAccounts.slice(startIndex, endIndex);
  }, [filteredAccounts, currentPage, itemsPerPage]);

  const totalFilteredItems = filteredAccounts.length;
  
  // Contar filtros ativos (excluindo cliente pois é sincronizado com searchTerm)
  const activeFiltersCount = useMemo(() => {
    const { cliente, periodo, ...otherFilters } = activeFilters;
    let count = Object.values(otherFilters).filter(value => value && value !== "").length;
    
    // Adicionar período se não for "todo-periodo" ou vazio
    if (periodo && periodo !== "todo-periodo") {
      count += 1;
    }
    
    return count;
  }, [activeFilters]);

  // Verificar se há filtros ativos para mostrar botão de limpar
  const hasActiveFilters = useMemo(() => {
    return activeFiltersCount > 0 || searchTerm.length > 0;
  }, [activeFiltersCount, searchTerm]);

  // Load accounts from API
  const loadAccounts = useCallback(async () => {
    setLoading(true);
    try {
      // Chamada ao endpoint com parâmetros - buscar TODAS as transações para filtrar corretamente
      const response = await financeiroService.getTransactions({
        transaction_type: "Receita", // Filtrar por receitas para contas a receber
        search: "",                  // A busca agora é feita no frontend para consistência com os filtros
        skip: 0,                     // Buscar desde o início
        limit: 2000                  // Buscar um número grande para pegar todas
      });

      // Extrair os dados da resposta
      const transactions = Array.isArray(response) ? response : response.transactions || [];
      
      // Filtrar apenas transações do tipo "Receita" no frontend
      const receitaTransactions = transactions.filter((transaction: any) => {
        const type = transaction.transaction_type || transaction.type;
        return type === "Receita";
      });
      
      // Mapear TODAS as transações (sem paginação aqui, paginação será feita no frontend)
      const allAccounts = receitaTransactions.map((transaction: any) => {
        // Usar transaction_date como campo principal de data
        const transactionDate = transaction.transaction_date || transaction.date || transaction.due_date || new Date().toISOString();
        
        const mappedAccount = {
          id: transaction.id,
          transaction_type: transaction.transaction_type || transaction.type || "Receita",
          description: transaction.description || transaction.title || "",
          amount: transaction.amount
            ? Number(transaction.amount)
            : 0,
          due_date: transactionDate,
          provider: transaction.client || transaction.provider || transaction.source || "N/A",
          account_type: "receber",
          status: transaction.status || "Em Aberto", // Usar o status exato da API
          created_at: transaction.created_at || new Date().toISOString(),
          // Preservar dados originais para edição
          original_data: transaction
        };
        
        return mappedAccount;
      });

      // Definir todas as contas e o total
      setAccounts(allAccounts);
      setTotalItems(allAccounts.length);
    } catch (error: any) {
      console.error("Erro ao carregar transações:", error.message);
      toast.error(`Erro ao carregar transações: ${error.message || "Erro desconhecido"}`);
      setAccounts([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  }, []); 

  // Load financial summary
  const loadSummary = useCallback(async () => {
    try {
      // Usar a mesma lógica de carregamento para consistência
      const response = await financeiroService.getTransactions({
        transaction_type: "Receita", // Filtrar por receitas para contas a receber
        skip: 0,                     // Buscar desde o início
        limit: 2000                  // Buscar um número grande para pegar todas
      });

      // Extrair os dados da resposta
      const transactions = Array.isArray(response) ? response : response.transactions || [];
      
      // Filtrar apenas transações do tipo "Receita" no frontend
      const receitaTransactions = transactions.filter((transaction: any) => {
        const type = transaction.transaction_type || transaction.type;
        return type === "Receita";
      });
      
      // Log para debug - mostrar algumas transações de exemplo
      if (receitaTransactions.length > 0) {
        console.log('📋 Exemplo de transações (primeiras 3):', receitaTransactions.slice(0, 3).map(t => ({
          id: t.id,
          date: t.date,
          due_date: t.due_date,
          transaction_date: t.transaction_date,
          amount: t.amount,
          status: t.status
        })));
      }
      
      // Função auxiliar para converter valores para número
      const parseValue = (value: any): number => {
        console.log('🔢 parseValue input:', value, typeof value);
        
        if (typeof value === 'number') {
          console.log('🔢 parseValue output (number):', value);
          return value;
        }
        if (typeof value === 'string') {
          // Remove símbolos de moeda e converte vírgulas para pontos
          const numericValue = value.replace(/[^\d,.-]/g, '').replace(',', '.');
          const parsed = parseFloat(numericValue);
          const result = isNaN(parsed) ? 0 : parsed;
          console.log('🔢 parseValue output (string):', {
            original: value,
            numeric: numericValue,
            parsed,
            result
          });
          return result;
        }
        console.log('🔢 parseValue output (default):', 0);
        return 0;
      };
      
      // Calcular resumo baseado nas transações (usando os mesmos valores que aparecem na tabela)
      const total = receitaTransactions.reduce((sum: number, transaction: any) => {
        return sum + parseValue(transaction.amount);
      }, 0);
      
      // Filtrar por status considerando as variações que podem vir da API
      const pending = receitaTransactions.filter((t: any) => {
        const status = (t.status || "Em Aberto").toLowerCase().trim();
        return status === 'em aberto' || status === 'aberto' || status === 'pending' || status === 'pendente';
      }).reduce((sum: number, transaction: any) => {
        return sum + parseValue(transaction.amount);
      }, 0);
      
      const received = receitaTransactions.filter((t: any) => {
        const status = (t.status || "").toLowerCase().trim();
        return status === 'paga' || status === 'pago' || status === 'paid' || status === 'recebido';
      }).reduce((sum: number, transaction: any) => {
        return sum + parseValue(transaction.amount);
      }, 0);
      
      const overdue = receitaTransactions.filter((t: any) => {
        const status = (t.status || "").toLowerCase().trim();
        const isOverdueStatus = status === 'vencida' || status === 'vencido' || status === 'overdue';
        
        // Verificar se a data de vencimento é ESTRITAMENTE anterior a hoje (excluindo hoje)
        const transactionDate = t.date || t.due_date || t.transaction_date;
        let isOverdueByDate = false;
        
        if (transactionDate) {
          const dateToCheck = new Date(transactionDate);
          const today = new Date();
          
          // Zerar as horas para comparar apenas a data
          today.setHours(0, 0, 0, 0);
          dateToCheck.setHours(0, 0, 0, 0);
          
          // Obter data de hoje em formato string para comparação adicional
          const todayString = today.toISOString().split('T')[0];
          const dateString = dateToCheck.toISOString().split('T')[0];
          
          // Se a data é ESTRITAMENTE anterior a hoje (não incluindo hoje)
          isOverdueByDate = dateToCheck < today && dateString !== todayString;
        }
        
        // Considera vencido se tem status de vencido OU se a data é estritamente anterior a hoje
        // MAS nunca considera vencido se a data é hoje
        const transactionDateString = transactionDate ? new Date(transactionDate).toISOString().split('T')[0] : null;
        const todayString = new Date().toISOString().split('T')[0];
        const isDueToday = transactionDateString === todayString;
        
        return (isOverdueStatus || isOverdueByDate) && !isDueToday;
      }).reduce((sum: number, transaction: any) => {
        return sum + parseValue(transaction.amount);
      }, 0);
      
      // Obter data atual para calcular vencimentos de hoje especificamente
      const today = new Date().toISOString().split('T')[0];
      console.log('🗓️ Data de hoje para comparação:', today);
      
      const dueToday = receitaTransactions.filter((t: any) => {
        const transactionDate = t.date || t.due_date || t.transaction_date;
        if (!transactionDate) return false;
        
        try {
          const dateToCheck = new Date(transactionDate);
          
          // Verificar se a data é válida
          if (isNaN(dateToCheck.getTime())) {
            console.warn('⚠️ Data inválida encontrada:', transactionDate);
            return false;
          }
          
          const dateString = dateToCheck.toISOString().split('T')[0];
          
          console.log('🔍 Comparando datas:', {
            id: t.id,
            dateString,
            today,
            isEqual: dateString === today,
            amount: t.amount
          });
          
          // Log para debug
          if (dateString === today) {
            console.log('✅ Transação que vence hoje encontrada:', {
              id: t.id,
              dateString,
              today,
              originalDate: transactionDate,
              amount: t.amount,
              parsedAmount: parseValue(t.amount)
            });
          }
          
          // Comparar diretamente as strings de data
          return dateString === today;
        } catch (error) {
          console.warn('❌ Erro ao processar data da transação:', transactionDate, error);
          return false;
        }
      }).reduce((sum: number, transaction: any) => {
        return sum + parseValue(transaction.amount);
      }, 0);
      
      console.log('💰 Resumo calculado:', {
        total,
        pending,
        received,
        overdue,
        dueToday
      });

      setSummary({
        total: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total),
        vehicles: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(overdue),
        dueToday: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(dueToday),
        toReceive: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pending),
        received: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(received),
      });
    } catch (error: any) {
      console.error("Erro ao carregar resumo:", {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
      });
      toast.error(`Erro ao carregar resumo: ${error.message || "Erro desconhecido"}`);
    }
  }, []); 
  
  useEffect(() => {
    loadAccounts();
    loadSummary();
  }, [loadAccounts, loadSummary]);

  
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [searchTerm, activeFilters]); 

  const handleFilterChange = useCallback((filters: any) => {
    setActiveFilters((prev: any) => ({ ...prev, ...filters }));
  }, []); 

  const handleDateFilterChange = useCallback((filters: any) => {
  
    setActiveFilters((prev: any) => ({ 
      ...prev, 
      periodo: filters.periodo || ""
    }));
  }, []); 

 

  const toggleFilter = () => {
    setIsFilterOpen(!isFilterOpen);
  };

  const toggleDateFilter = () => {
    setIsDateFilterOpen(!isDateFilterOpen);
  };

  // Toggle individual item selection (single selection only)
  const toggleItem = (id: number) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      // Se já está selecionado, desmarcar
      newSelected.delete(id);
    } else {
      // Se não está selecionado, limpar seleção anterior e selecionar apenas este
      newSelected.clear();
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
  };

  const handleDelete = async () => {
    if (selectedItems.size === 0) return;

    const confirmMessage = "Tem certeza que deseja deletar esta transação?";

    if (!confirm(confirmMessage)) return;

    try {
      // Para transações, fazemos delete individual para cada ID
      const deletePromises = Array.from(selectedItems).map((id) =>
        financeiroService.deleteTransaction(id)
      );

      await Promise.all(deletePromises);

      toast.success("Transação deletada!");
      setSelectedItems(new Set());

      // Recarregar dados após deletar
      await loadAccounts();
      await loadSummary();
    } catch (error: any) {
      console.error("Erro ao deletar transação:", error);
      toast.error(`Erro ao deletar transação: ${error.message || "Erro desconhecido"}`);
    }
  };

  const handleEdit = (account: Account) => {
    setEditingAccount(account);
    setIsAddModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsAddModalOpen(false);
    setEditingAccount(null);
  };

  const modalKey = useMemo(
    () =>
      editingAccount
        ? `edit-${editingAccount.id}-${Date.now()}`
        : `add-${Date.now()}`,
    [editingAccount, isAddModalOpen]
  );

  const handleModalSuccess = useCallback(async () => {
    handleCloseModal();
    toast.success(editingAccount ? "Transação atualizada!" : "Transação adicionada!");
    // Aguarda um tempo para a API processar antes de recarregar
    setTimeout(async () => {
      await loadAccounts();
      await loadSummary();
      if (currentPage !== 1) {
        setCurrentPage(1);
      }
    }, 1500);
  }, [editingAccount, loadAccounts, loadSummary, currentPage]);

  const totalPages = Math.ceil(totalFilteredItems / itemsPerPage);

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      // Limpar seleção ao trocar de página já que o item pode não estar na nova página
      setSelectedItems(new Set());
    }
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxPagesToShow = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

    if (endPage - startPage + 1 < maxPagesToShow) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  };

  const handleExport = () => {
    const rows = filteredAccounts.map((a) => ({
      tipo: a.transaction_type,
      descricao: a.description,
      valor: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(a.amount) || 0),
      data: new Date(a.due_date).toLocaleDateString('pt-BR'),
      status: a.status,
      cliente: a.provider,
    }));

    exportToPDF({
      title: 'Contas a Receber',
      columns: [
        { header: 'Tipo', key: 'tipo' },
        { header: 'Descrição', key: 'descricao' },
        { header: 'Valor', key: 'valor' },
        { header: 'Data', key: 'data' },
        { header: 'Status', key: 'status' },
        { header: 'Cliente', key: 'cliente' },
      ],
      rows,
      filename: 'contas-a-receber.pdf',
    });
  };

  return (
    <div className="bg-[#1E252B] rounded-2xl p-3 md:p-6 flex flex-col gap-4 md:gap-6 font-poppins h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-white">
              Contas a Receber
            </h1>
            <p className="text-sm md:text-base text-white">
              Gerencie as contas a receber da empresa
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
        <div className="bg-red-50 rounded-lg p-3 md:p-4 flex items-center gap-3">
          <div className="w-3 h-3 bg-red-500 rounded-full"></div>
          <div>
            <span className="text-xs text-gray-600 block">Vencidos</span>
            <div className="text-base md:text-lg font-semibold text-red-500">
              {summary.vehicles}
            </div>
          </div>
        </div>
        <div className="bg-orange-50 rounded-lg p-3 md:p-4 flex items-center gap-3">
          <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
          <div>
            <span className="text-xs text-gray-600 block">Vencem hoje</span>
            <div className="text-base md:text-lg font-semibold text-orange-500">
              {summary.dueToday}
            </div>
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3 md:p-4 flex items-center gap-3">
          <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
          <div>
            <span className="text-xs text-gray-600 block">A Receber</span>
            <div className="text-base md:text-lg font-semibold text-gray-500">
              {summary.toReceive}
            </div>
          </div>
        </div>
        <div className="bg-green-50 rounded-lg p-3 md:p-4 flex items-center gap-3">
          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
          <div>
            <span className="text-xs text-gray-600 block">Recebidos</span>
            <div className="text-base md:text-lg font-semibold text-green-500">
              {summary.received}
            </div>
          </div>
        </div>
        <div className="bg-blue-50 rounded-lg p-3 md:p-4 flex items-center gap-3 sm:col-span-2 lg:col-span-1">
          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
          <div>
            <span className="text-xs text-gray-600 block">Total</span>
            <div className="text-base md:text-lg font-semibold text-blue-500">
              {summary.total}
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center bg-white rounded-lg p-2 gap-4 lg:gap-0 lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            className="bg-red-500 hover:bg-red-600 text-white text-sm"
            onClick={() => setIsAddModalOpen(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Adicionar</span>
            <span className="sm:hidden">Add</span>
          </Button>
          <Button
            variant="outline"
            className="text-gray-600 border-gray-300 text-sm"
            onClick={() => {
              if (selectedItems.size === 1) {
                const accountId = Array.from(selectedItems)[0];
                const account = filteredAccounts.find(
                  (acc) => acc.id === accountId
                );
                if (account) {
                  handleEdit(account);
                }
              } else {
                toast.error("Selecione uma conta para editar");
              }
            }}
          >
            <Users className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Editar</span>
            <span className="sm:hidden">Edit</span>
          </Button>
          <Button
            variant="outline"
            className="text-gray-600 border-gray-300 text-sm"
            onClick={handleDelete}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Deletar</span>
            <span className="sm:hidden">Del</span>
          </Button>
          <FiltroDataDropdown
            onFilterChange={handleDateFilterChange}
            isOpen={isDateFilterOpen}
            onToggle={toggleDateFilter}
            buttonText={getDateButtonText()}
            className="inline-block"
          />
          <Button
            variant="outline"
            className={`text-gray-600 border-gray-300 text-sm relative ${
              isFilterOpen ? "bg-blue-50 border-blue-300 text-blue-600" : ""
            } ${
              activeFiltersCount > 0
                ? "bg-orange-50 border-orange-300 text-orange-600"
                : ""
            }`}
            onClick={toggleFilter}
          >
            <Filter className="w-4 h-4 mr-2" />
            <span className="hidden md:inline">Filtros avançados</span>
            <span className="md:hidden">Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </Button>
          {hasActiveFilters && (
            <Button
              variant="outline"
              className="text-red-600 border-red-300 hover:bg-red-50 text-sm"
              onClick={handleClearAllFilters}
            >
              <X className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Limpar filtros</span>
              <span className="sm:hidden">Limpar</span>
            </Button>
          )}
          <Button
            variant="outline"
            className="text-gray-600 border-gray-300 text-sm"
            onClick={handleExport}
          >
            <Download className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Exportar</span>
            <span className="sm:hidden">Exp</span>
          </Button>
        </div>

        <div className="hidden lg:block h-px w-full bg-[#E8ECEF] xl:h-6 xl:w-px mx-4"></div>

        <div className="relative w-full lg:flex-1 lg:max-w-md">
          <Input
            type="search"
            placeholder="Digite sua busca"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-10 w-full rounded-[10px] bg-[#E8ECEF] pl-4 pr-10 text-[#5E5B5B] border-none"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#485B6B]" />
        </div>
      </div>

      {isFilterOpen && (
        <FiltroContas onFilterChange={handleFilterChange} className="mb-4" />
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-2">
        {/* Desktop Table View */}
        <div className="hidden lg:block bg-white rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-100 border-none border-gray-200">
                <TableHead className="text-gray-700 font-medium px-4 rounded-l-xl">
                  Tipo
                </TableHead>
                <TableHead className="text-gray-700 font-medium px-4">
                  Descrição
                </TableHead>
                <TableHead className="text-gray-700 font-medium px-4">
                  Valor
                </TableHead>
                <TableHead className="text-gray-700 font-medium px-4">
                  Data
                </TableHead>
                <TableHead className="text-gray-700 rounded-r-xl font-medium px-4">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center py-8 text-gray-500"
                  >
                    Carregando...
                  </TableCell>
                </TableRow>
              ) : paginatedAccounts.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center py-8 text-gray-500"
                  >
                    {totalFilteredItems === 0 && accounts.length > 0
                      ? "Nenhuma conta encontrada com os filtros aplicados"
                      : "Nenhuma conta encontrada"}
                  </TableCell>
                </TableRow>
              ) : (
                paginatedAccounts.map((account) => {
                  const isSelected = selectedItems.has(account.id);
                  return (
                    <TableRow
                      key={account.id}
                      className={`border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                        isSelected ? "bg-gray-100" : ""
                      }`}
                      onClick={() => toggleItem(account.id)}
                    >
                      <TableCell className="px-4">
                        <span
                          className={`text-sm ${
                            isSelected
                              ? "font-bold text-gray-900"
                              : "text-gray-900"
                          }`}
                        >
                          {account.transaction_type}
                        </span>
                      </TableCell>
                      <TableCell className="px-4">
                        <span
                          className={`text-sm ${
                            isSelected
                              ? "font-bold text-gray-900"
                              : "text-gray-900"
                          }`}
                        >
                          {account.description}
                        </span>
                      </TableCell>
                      <TableCell className="px-4">
                        <span
                          className={`text-sm font-mono ${
                            isSelected
                              ? "font-bold text-gray-900"
                              : "text-gray-900"
                          }`}
                        >
                          {`R$ ${Number(account.amount).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}`}
                        </span>
                      </TableCell>
                      <TableCell className="px-4">
                        <span
                          className={`text-sm ${
                            isSelected
                              ? "font-bold text-gray-900"
                              : "text-gray-900"
                          }`}
                        >
                          {new Date(account.due_date).toLocaleDateString("pt-BR")}
                        </span>
                      </TableCell>
                      <TableCell className="px-4">
                        <StatusBadge status={account.status} />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="lg:hidden space-y-4">
          {loading ? (
            <div className="text-center py-8 text-gray-500">Carregando...</div>
          ) : paginatedAccounts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {totalFilteredItems === 0 && accounts.length > 0
                ? "Nenhuma conta encontrada com os filtros aplicados"
                : "Nenhuma conta encontrada"}
            </div>
          ) : (
            paginatedAccounts.map((account) => {
              const isSelected = selectedItems.has(account.id);
              return (
                <div
                  key={account.id}
                  className={`border border-gray-200 rounded-lg p-4 space-y-3 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-gray-100 border-gray-400"
                      : "bg-white hover:bg-gray-50"
                  }`}
                  onClick={() => toggleItem(account.id)}
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Tipo:</span>
                      <span
                        className={`text-sm font-medium ${
                          isSelected ? "text-gray-900 font-bold" : "text-gray-900"
                        }`}
                      >
                        {account.transaction_type}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Valor:</span>
                      <span
                        className={`text-lg font-bold font-mono ${
                          isSelected ? "text-gray-900" : "text-gray-900"
                        }`}
                      >
                        {`R$ ${Number(account.amount).toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}`}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Data:</span>
                      <span
                        className={`text-sm ${
                          isSelected ? "text-gray-900 font-bold" : "text-gray-900"
                        }`}
                      >
                        {new Date(account.due_date).toLocaleDateString("pt-BR")}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Status:</span>
                      <StatusBadge status={account.status} />
                    </div>
                    <div className="pt-2 border-t border-gray-100">
                      <span className="text-sm text-gray-500 block mb-1">
                        Descrição:
                      </span>
                      <span
                        className={`text-sm ${
                          isSelected ? "text-gray-900 font-bold" : "text-gray-900"
                        }`}
                      >
                        {account.description}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 px-4">
            <div className="text-sm text-gray-600">
              Mostrando {(currentPage - 1) * itemsPerPage + 1} a{" "}
              {Math.min(currentPage * itemsPerPage, totalFilteredItems)} de{" "}
              {totalFilteredItems} resultados
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPreviousPage}
                disabled={currentPage === 1}
                className="text-gray-600"
              >
                Anterior
              </Button>
              {getPageNumbers().map((page) => (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => goToPage(page)}
                  className={
                    currentPage === page
                      ? "bg-red-500 hover:bg-red-600 text-white"
                      : "text-gray-600"
                  }
                >
                  {page}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={goToNextPage}
                disabled={currentPage === totalPages}
                className="text-gray-600"
              >
                Próximo
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {isAddModalOpen && (
        <AdicionarTransacaoModal
          key={modalKey}
          isOpen={isAddModalOpen}
          onClose={handleCloseModal}
          onSuccess={handleModalSuccess}
          editingTransaction={editingAccount?.original_data || null}
          defaultTransactionType="Receita"
        />
      )}
    </div>
  );
}

