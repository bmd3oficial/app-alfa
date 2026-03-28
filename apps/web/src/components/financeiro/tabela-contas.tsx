"use client";

import React, { useRef, useLayoutEffect, useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Receipt,
  Check,
  Trash,
  Pencil,
  PlusCircle,
  Calendar,
  User,
  DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { financeiroService } from "@/lib/api";
import { toast } from "sonner";
import { useMediaQuery } from "@/lib/hooks/use-media-query";

interface Account {
  id: number;
  transaction_type: string;
  description: string;
  status: string;
  value: string;
  due_date: string;
  provider: string;
  account_type: string;
  created_at: string;
  responsible?: string;
  payment_method?: string;
  reference_number?: string;
  updated_at?: string;
  paid_at?: string;
}

const COLUMNS = [
  { key: "transaction_type", label: "Transação", align: "left" },
  { key: "responsible", label: "Responsável", align: "center" },
  { key: "value", label: "Valor", align: "center" },
  { key: "due_date", label: "Data", align: "center" },
] as const;

interface TabelaContasProps {
  tab: "pagar" | "receber";
  onNovaContaClick: () => void;
  onTabChange: (tab: "pagar" | "receber") => void;
  searchTerm?: string;
  onEditConta?: (account: Account) => void;
  onAccountsUpdated?: () => void;
}

function useTabIndicator(
  activeTab: string,
  containerRef: React.RefObject<HTMLDivElement | null>,
  tabRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>
) {
  const [style, setStyle] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    function update() {
      const container = containerRef.current;
      const btn = tabRefs.current[activeTab];
      if (container && btn) {
        const { left: cl } = container.getBoundingClientRect();
        const { left: bl, width } = btn.getBoundingClientRect();
        setStyle({ left: bl - cl, width });
      }
    }
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [activeTab, containerRef, tabRefs]);

  return style;
}

export default function TabelaContas({
  tab,
  onNovaContaClick,
  onTabChange,
  searchTerm = "",
  onEditConta,
  onAccountsUpdated,
}: TabelaContasProps) {
  console.log("Componente TabelaContas carregado - página iniciada");
  
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const indicator = useTabIndicator(tab, containerRef, tabRefs);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage] = useState(10);

  const cellClass = "text-xs font-normal text-[#485B6B]";

  const loadAccounts = async () => {
    console.log("Iniciando carregamento de contas...", { tab, searchTerm, currentPage });
    setLoading(true);
    try {
      const params: Record<string, any> = { 
        account_type: tab,
        search: searchTerm.trim() || undefined,
        skip: (currentPage - 1) * itemsPerPage,
        limit: itemsPerPage,
        order_by: 'created_at', // Garante ordenação por data de criação
        order: 'desc' // Mais recentes primeiro
      };
      
      const response = await financeiroService.getContas(params);
      console.log("Contas recebidas:", response);
      const accountsData = Array.isArray(response) ? response : response.accounts || [];
      const totalCount = Array.isArray(response) ? response.length : response.total || accountsData.length;

      setAccounts(accountsData);
      setTotalItems(totalCount);
      setSelectedItems(new Set());
      setSelectAll(false);
    } catch (error: any) {
      console.error("Erro ao carregar contas:", {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
      });
      toast.error(`Erro ao carregar contas: ${error.message || "Erro desconhecido"}`);
      setAccounts([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  };

  // Carrega contas quando tab, searchTerm ou currentPage mudam
  useEffect(() => {
    console.log("useEffect executado - carregando contas...", { tab, searchTerm, currentPage });
    loadAccounts();
  }, [tab, searchTerm, currentPage]);

  // Reseta para a primeira página quando tab ou searchTerm mudam
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    } else {
      // Se já estiver na página 1, força recarregar
      loadAccounts();
    }
  }, [searchTerm, tab]);

  const handleNovaContaClick = () => {
    onNovaContaClick();
    // Reseta para a primeira página e recarrega os dados
    setCurrentPage(1);
    loadAccounts();
    if (onAccountsUpdated) onAccountsUpdated();
  };

  const toggleItem = (id: number) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
    setSelectAll(newSelected.size === accounts.length);
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedItems(new Set());
      setSelectAll(false);
    } else {
      setSelectedItems(new Set(accounts.map((acct) => acct.id)));
      setSelectAll(true);
    }
  };

  const handleMarcarComoPago = async () => {
    if (selectedItems.size === 0) return;

    try {
      if (selectedItems.size === 1) {
        const accountId = Array.from(selectedItems)[0];
        await financeiroService.marcarComoPago(accountId);
        toast.success("Conta marcada como paga!");
      } else {
        await financeiroService.bulkAction({
          action: "mark_paid",
          account_ids: Array.from(selectedItems),
        });
        toast.success(`${selectedItems.size} contas marcadas como pagas!`);
      }
      setSelectedItems(new Set());
      setSelectAll(false);
      loadAccounts(); // Recarrega os dados após a ação
      if (onAccountsUpdated) onAccountsUpdated();
    } catch (error: any) {
      console.error("Erro ao marcar como pago:", {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
      });
      toast.error(`Erro ao marcar como pago: ${error.message || "Erro desconhecido"}`);
    }
  };

  const handleDeletar = async () => {
    if (selectedItems.size === 0) return;

    const confirmMessage = selectedItems.size === 1 
      ? "Tem certeza que deseja deletar esta conta?" 
      : `Tem certeza que deseja deletar ${selectedItems.size} contas?`;

    if (!confirm(confirmMessage)) return;

    try {
      if (selectedItems.size === 1) {
        const accountId = Array.from(selectedItems)[0];
        await financeiroService.deleteConta(accountId);
        toast.success("Conta deletada!");
      } else {
        await financeiroService.bulkAction({
          action: "delete",
          account_ids: Array.from(selectedItems),
        });
        toast.success(`${selectedItems.size} contas deletadas!`);
      }
      setSelectedItems(new Set());
      setSelectAll(false);
      loadAccounts(); // Recarrega os dados após a ação
      if (onAccountsUpdated) onAccountsUpdated();
    } catch (error: any) {
      console.error("Erro ao deletar:", {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
      });
      toast.error(`Erro ao deletar conta(s): ${error.message || "Erro desconhecido"}`);
    }
  };

  const handleEditar = () => {
    if (selectedItems.size !== 1) {
      toast.error("Selecione apenas uma conta para editar");
      return;
    }
    
    const accountId = Array.from(selectedItems)[0];
    const account = accounts.find(acc => acc.id === accountId);
    
    if (account && onEditConta) {
      onEditConta(account);
      setSelectedItems(new Set());
      setSelectAll(false);
    }
  };

  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      setSelectedItems(new Set());
      setSelectAll(false);
    }
  };

  const goToPreviousPage = () => {
    goToPage(currentPage - 1);
  };

  const goToNextPage = () => {
    goToPage(currentPage + 1);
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

  const AccountCard = ({ account }: { account: Account }) => (
    <Card className="mb-3 border border-gray-200 hover:border-[#FD0544] transition-colors">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <Checkbox 
              checked={selectedItems.has(account.id)}
              onCheckedChange={() => toggleItem(account.id)}
              className="h-4 w-4 border-[#485B6B] data-[state=checked]:bg-[#FD0544] data-[state=checked]:border-[#FD0544] hover:border-[#FD0544] transition-colors"
            />
            <div>
              <h3 className="font-medium text-[#1B2228] text-sm truncate max-w-[200px]">
                {account.transaction_type}
              </h3>
              <p className="text-xs text-[#485B6B] flex items-center gap-1 mt-1">
                <User className="w-3 h-3" />
                {account.responsible || "N/A"}
              </p>
            </div>
          </div>
          <Badge 
            className={`text-xs px-2 py-1 rounded-full ${
              account.status.toLowerCase() === "pago" || account.status.toLowerCase() === "recebido"
                ? "bg-green-100 text-green-800"
                : account.status.toLowerCase() === "vencido"
                ? "bg-red-100 text-red-800"
                : "bg-gray-100 text-gray-800"
            }`}
          >
            {account.status}
          </Badge>
        </div>
        
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-gray-400" />
            <div>
              <p className="text-muted-foreground text-xs">Valor</p>
              <p className="font-medium font-mono">{account.value}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <div>
              <p className="text-muted-foreground text-xs">Vencimento</p>
              <p className="font-medium">{new Date(account.due_date).toLocaleDateString('pt-BR')}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="w-full">
      <section className="bg-white rounded-sm shadow-sm p-6 flex flex-col gap-4">
        {/* header + switch */}
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#FD0544]" />
            <h1 className="text-base font-semibold text-[#1B2228]">
              Contas
            </h1>
          </div>

          <div className="flex justify-center -mt-4">
            <div
              ref={containerRef}
              className="relative flex bg-[#E8ECEF] rounded-xl p-1"
            >
              <span
                className="absolute top-1 bottom-1 bg-white rounded-lg shadow-md transition-all duration-300"
                style={{
                  transform: `translateX(${indicator.left}px)`,
                  width: indicator.width,
                }}
              />
              {[{ key: "pagar", label: "A pagar" }, { key: "receber", label: "A receber" }].map(({ key, label }) => (
                <button
                  key={key}
                  ref={(el) => {
                    tabRefs.current[key] = el;
                  }}
                  onClick={() => onTabChange(key as "pagar" | "receber")}
                  className={`relative z-10 px-6 py-2 text-xs font-medium ${
                    tab === key ? "text-[#1B2228]" : "text-[#485B6B]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Mobile: Cards */}
        {!isDesktop && (
          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex items-center justify-center h-32 text-[#485B6B]">Carregando...</div>
            ) : accounts.length === 0 ? (
              <div className="text-center py-8 text-[#485B6B]">
                Nenhuma conta encontrada
              </div>
            ) : (
              <div className="space-y-2">
                {accounts.map((account) => (
                  <AccountCard key={account.id} account={account} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Desktop: Tabela */}
        {isDesktop && (
          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex items-center justify-center h-32 text-[#485B6B]">Carregando...</div>
            ) : accounts.length === 0 ? (
              <div className="text-center py-8 text-[#485B6B]">
                Nenhuma conta encontrada
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#E8ECEF] border-none hover:bg-[#E8ECEF]">
                    <TableHead className="rounded-l-xl text-center">
                      <div className="flex justify-center">
                        <Checkbox 
                          checked={selectAll}
                          onCheckedChange={toggleSelectAll}
                          className="h-4 w-4 border-[#485B6B] data-[state=checked]:bg-[#FD0544] data-[state=checked]:border-[#FD0544] hover:border-[#FD0544] transition-colors"
                        />
                      </div>
                    </TableHead>
                    {COLUMNS.map(({ key, label, align }) => (
                      <TableHead
                        key={key}
                        className={`text-sm font-medium text-[#485B6B] ${
                          align === "center" ? "text-center" : ""
                        }`}
                      >
                        {label}
                      </TableHead>
                    ))}
                    <TableHead className="text-sm font-medium text-[#485B6B] text-center">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((acct) => (
                    <TableRow key={acct.id} className="border-none py-0.5 hover:bg-[#F8F9FA] transition-colors">
                      <TableCell className={`${cellClass} text-center`}>
                        <div className="flex justify-center">
                          <Checkbox 
                            checked={selectedItems.has(acct.id)}
                            onCheckedChange={() => toggleItem(acct.id)}
                            className="h-4 w-4 border-[#485B6B] data-[state=checked]:bg-[#FD0544] data-[state=checked]:border-[#FD0544] hover:border-[#FD0544] transition-colors"
                          />
                        </div>
                      </TableCell>
                      {COLUMNS.map(({ key, align }) => (
                        <TableCell
                          key={key}
                          className={`${cellClass} ${
                            align === "center" ? "text-center" : ""
                          }`}
                        >
                          {key === "due_date" ? new Date(acct.due_date).toLocaleDateString('pt-BR') : acct[key] || "N/A"}
                        </TableCell>
                      ))}
                      <TableCell className={`${cellClass} text-center`}>
                        <Badge 
                          className={`text-xs px-2 py-1 rounded-full ${
                            acct.status.toLowerCase() === "pago" || acct.status.toLowerCase() === "recebido"
                              ? "bg-green-100 text-green-800"
                              : acct.status.toLowerCase() === "vencido"
                              ? "bg-red-100 text-red-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {acct.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row items-center p-4 border-t border-gray-200 gap-4 sm:gap-0">
          <div className="text-sm text-[#485B6B] w-full sm:w-1/3 text-center sm:text-left">
            Mostrando {(currentPage - 1) * itemsPerPage + 1} a {Math.min(currentPage * itemsPerPage, totalItems)} de um total de {totalItems}
          </div>
          <div className="flex-1 flex items-center justify-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0 text-[#485B6B] border-[#485B6B]"
              onClick={goToPreviousPage}
              disabled={currentPage === 1}
            >
              ←
            </Button>
            {getPageNumbers().map((page) => (
              <Button
                key={page}
                variant={page === currentPage ? "default" : "outline"}
                size="sm"
                className={`h-8 w-8 p-0 ${
                  page === currentPage
                    ? "bg-[#FD0544] text-white"
                    : "text-[#485B6B] border-[#485B6B]"
                }`}
                onClick={() => goToPage(page)}
              >
                {page}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0 text-[#485B6B] border-[#485B6B]"
              onClick={goToNextPage}
              disabled={currentPage === totalPages}
            >
              →
            </Button>
          </div>
          <div className="w-full sm:w-1/3"></div>
        </div>

        {/* ações */}
        <footer className="flex flex-col sm:flex-row items-start sm:items-center justify-between pt-4 gap-4">
          {selectedItems.size > 0 && (
            <div className="flex items-center gap-2 text-sm text-[#485B6B]">
              <Check className="w-4 h-4 text-[#FD0544]" />
              <span>{selectedItems.size} item{selectedItems.size > 1 ? 's' : ''} selecionado{selectedItems.size > 1 ? 's' : ''}</span>
            </div>
          )}
          
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              disabled={selectedItems.size === 0}
              onClick={handleMarcarComoPago}
              className="flex items-center gap-2 text-[#485B6B] disabled:opacity-50 disabled:cursor-not-allowed hover:border-[#FD0544] hover:text-[#FD0544] transition-colors"
            >
              <Check className="w-4 h-4" />
              <span className="hidden sm:inline">Marcar como Pago</span>
              <span className="sm:hidden">Pago</span>
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              disabled={selectedItems.size === 0}
              onClick={handleDeletar}
              className="flex items-center gap-2 text-[#485B6B] disabled:opacity-50 disabled:cursor-not-allowed hover:border-[#FD0544] hover:text-[#FD0544] transition-colors"
            >
              <Trash className="w-4 h-4" />
              <span className="hidden sm:inline">Deletar</span>
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              disabled={selectedItems.size !== 1}
              onClick={handleEditar}
              className="flex items-center gap-2 text-[#485B6B] disabled:opacity-50 disabled:cursor-not-allowed hover:border-[#FD0544] hover:text-[#FD0544] transition-colors"
            >
              <Pencil className="w-4 h-4" />
              <span className="hidden sm:inline">Editar</span>
            </Button>
          </div>

          <Button
            variant="default"
            onClick={handleNovaContaClick}
            className="flex items-center gap-2 bg-[#FD0544] hover:bg-[#E0043A] transition-colors w-full sm:w-auto"
          >
            <PlusCircle className="w-5 h-5" />
            <span className="hidden sm:inline">Nova conta</span>
            <span className="sm:hidden">Nova</span>
          </Button>
        </footer>
      </section>
    </div>
  );
}