"use client";

import { Card, CardContent } from "@/components/ui/card";
import { BarChart } from "lucide-react";
import React, { useState, useRef, useLayoutEffect, useEffect } from "react";
import { financeiroService } from "../../lib/api";
import { useAutoTransactions } from "../../lib/auto-transactions";
import { useFinanceiro } from "../../context/FinanceiroContext";
import AdicionarTransacaoModal from "./adicionar-transacao-modal";
import DeletarTransacaoModal from "./deletar-transacao-modal";
import ConfiguracoesFinanceiroModal from "./configuracoes-financeiro-modal";

interface CardTransacoesProps {
  searchTerm?: string;
}

interface Transaction {
  id: string | number;
  transaction_type: "Receita" | "Despesa";
  category: string;
  amount: string;
  description?: string;
  transaction_date: string;
  payment_method?: string;
  source?: string;
  cost_center?: string;
}

export default function CardTransacoes({
  searchTerm = "",
}: CardTransacoesProps) {
  const [transactionsTab, setTransactionsTab] = useState<
    "todas" | "automaticas" | "manuais" | "excluidas"
  >("todas");
  const [manualTransactions, setManualTransactions] = useState<Transaction[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [isAddTransactionModalOpen, setIsAddTransactionModalOpen] =
    useState(false);
  const [isDeleteTransactionModalOpen, setIsDeleteTransactionModalOpen] =
    useState(false);
  const [transactionToDelete, setTransactionToDelete] =
    useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfiguracoesModalOpen, setIsConfiguracoesModalOpen] =
    useState(false);

  // Transações automáticas e contexto financeiro
  const { autoTransactions } = useAutoTransactions();
  const {
    deletedAutoTransactions,
    excludeAutoTransaction,
    restoreAllAutoTransactions,
    triggerRefresh,
  } = useFinanceiro();

  // Removed localStorage management - now handled by context

  const handleDeleteTransaction = async () => {
    if (!transactionToDelete) return;

    setIsDeleting(true);
    try {
      if (transactionToDelete.source === "Automática") {
        // Para transações automáticas, usar contexto para excluir
        excludeAutoTransaction(transactionToDelete.id.toString());
      } else {
        // Para transações manuais, deletar do banco de dados
        await financeiroService.deleteTransaction(
          Number(transactionToDelete.id)
        );

        // Recarregar transações manuais
        const data = await financeiroService.getTransactions();
        setManualTransactions(data || []);

        // Trigger refresh nos gráficos
        triggerRefresh();
      }

      setIsDeleteTransactionModalOpen(false);
      setTransactionToDelete(null);
    } catch (error) {
      console.error("Erro ao deletar transação:", error);
      alert("Erro ao deletar transação. Tente novamente.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRestoreAutoTransactions = () => {
    restoreAllAutoTransactions();
  };

  const handleClearAllDeleted = async () => {
    if (
      confirm(
        "Tem certeza que deseja limpar o histórico de transações ocultadas? Esta ação não pode ser desfeita."
      )
    ) {
      const deletedIds = Array.from(deletedAutoTransactions).map((id) =>
        parseInt(id, 10)
      );
      if (deletedIds.length > 0) {
        try {
          await financeiroService.bulkDeleteAccounts(deletedIds);
          restoreAllAutoTransactions();
        } catch (error) {
          console.error("Erro ao limpar transações excluídas:", error);
        }
      }
    }
  };

  const transacoesTabContainerRef = useRef<HTMLDivElement>(null);
  const transacoesTabButtonRefs = useRef<{
    [key: string]: HTMLButtonElement | null;
  }>({});
  const [transacoesTabIndicatorStyle, setTransacoesTabIndicatorStyle] =
    useState({ left: 0, width: 0 });

  useEffect(() => {
    const fetchManualTransactions = async () => {
      try {
        const data = await financeiroService.getTransactions();
        setManualTransactions(data || []);
      } catch (error) {
        console.error("Erro ao carregar transações manuais:", error);
        setManualTransactions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchManualTransactions();
  }, []);

const getTodayDateRange = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  return {
    start: today.toISOString(),
    end: tomorrow.toISOString()
  };
};

  // Combina transações automáticas e manuais
  const allTransactions = React.useMemo(() => {
    const autoFormatted: Transaction[] = autoTransactions
      .filter((at) => !deletedAutoTransactions.has(at.id)) // Filtrar transações automáticas excluídas
      .map((at) => ({
        id: at.id,
        transaction_type: at.transaction_type,
        category: at.category,
        amount: at.amount,
        description: at.description,
        transaction_date: at.date,
        source: "Automática",
        cost_center: at.cost_center,
      }));

    const manualFormatted: Transaction[] = manualTransactions.map((mt) => ({
      id: mt.id,
      transaction_type: mt.transaction_type as "Receita" | "Despesa",
      category: mt.category,
      amount: mt.amount,
      description: mt.description,
      transaction_date: mt.transaction_date,
      payment_method: mt.payment_method,
      source: "Manual",
      cost_center: undefined,
    }));

    return [...autoFormatted, ...manualFormatted];
  }, [autoTransactions, manualTransactions, deletedAutoTransactions]);

  // Transações excluídas (apenas automáticas)
  const deletedTransactions = React.useMemo(() => {
    return autoTransactions
      .filter((at) => deletedAutoTransactions.has(at.id)) // Apenas as excluídas
      .map((at) => ({
        id: at.id,
        transaction_type: at.transaction_type,
        category: at.category,
        amount: at.amount,
        description: at.description,
        transaction_date: at.date,
        source: "Automática",
        cost_center: at.cost_center,
      }));
  }, [autoTransactions, deletedAutoTransactions]);

  const updateIndicatorPosition = (
    containerRef: React.RefObject<HTMLDivElement | null>,
    buttonRefs: React.RefObject<{ [key: string]: HTMLButtonElement | null }>,
    activeTab: string,
    setIndicatorStyle: React.Dispatch<
      React.SetStateAction<{ left: number; width: number }>
    >
  ) => {
    if (containerRef.current && buttonRefs.current?.[activeTab]) {
      const containerRect = containerRef.current.getBoundingClientRect();
      const selectedButtonRect =
        buttonRefs.current[activeTab]!.getBoundingClientRect();
      setIndicatorStyle({
        left: selectedButtonRect.left - containerRect.left,
        width: selectedButtonRect.width,
      });
    }
  };

  useLayoutEffect(() => {
    updateIndicatorPosition(
      transacoesTabContainerRef,
      transacoesTabButtonRefs,
      transactionsTab,
      setTransacoesTabIndicatorStyle
    );
  }, [transactionsTab]);

  useLayoutEffect(() => {
    const handleResize = () => {
      updateIndicatorPosition(
        transacoesTabContainerRef,
        transacoesTabButtonRefs,
        transactionsTab,
        setTransacoesTabIndicatorStyle
      );
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [transactionsTab]);

  // Filtrar transações baseado na aba ativa e searchTerm
const filteredTransactions = React.useMemo(() => {
  let filtered: Transaction[];

  if (transactionsTab === "excluidas") {
    filtered = deletedTransactions;
  } else if (transactionsTab === "automaticas") {
    filtered = allTransactions.filter(
      (t: Transaction) => t.source === "Automática"
    );
  } else if (transactionsTab === "manuais") {
    filtered = allTransactions.filter(
      (t: Transaction) => t.source === "Manual"
    );
  } else {
    filtered = allTransactions;
  }

    const todayRange = getTodayDateRange();
  filtered = filtered.filter((transaction: Transaction) => {
    const transactionDate = new Date(transaction.transaction_date);
    return transactionDate >= new Date(todayRange.start) && 
           transactionDate < new Date(todayRange.end);
  });

 if (searchTerm) {
    const searchLower = searchTerm.toLowerCase();
    filtered = filtered.filter(
      (transaction: Transaction) =>
        (transaction.description &&
          transaction.description.toLowerCase().includes(searchLower)) ||
        (transaction.category &&
          transaction.category.toLowerCase().includes(searchLower)) ||
        (transaction.amount &&
          transaction.amount.toLowerCase().includes(searchLower))
    );
  }

  return filtered;
}, [allTransactions, deletedTransactions, transactionsTab, searchTerm]);

  return (
    <Card className="col-span-1 xl:col-span-2 bg-white w-full h-auto min-h-[140px]">
      <CardContent className="p-2 sm:p-4 overflow-x-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-2">
          <h3 className="font-semibold text-xs sm:text-sm flex items-center gap-1">
            <BarChart className="w-3 h-3 sm:w-4 sm:h-4 text-pink-500" />{" "}
            Transações De Hoje
          </h3>
        </div>
        <div
          className="overflow-auto max-h-[400px] scrollbar-hide"
          style={{ scrollbarWidth: "none" }}
        >
          <table className="w-full min-w-[300px] text-xs text-[#485B6B]">
            <thead>
              <tr className="bg-gray-200 text-black">
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 tracking-wider">
                  Tipo
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 tracking-wider">
                  Categoria
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 tracking-wider">
                  Valor
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 tracking-wider">
                  Descrição
                </th>
                <th className="px-2 sm:px-4 py-2 text-left text-xs font-medium text-gray-500 tracking-wider">
                  Data
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center p-4 text-gray-500">
                    Carregando transações...
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center p-4 text-gray-500">
                    Nenhuma transação{" "}
                    {transactionsTab === "automaticas"
                      ? "automática"
                      : transactionsTab === "manuais"
                      ? "manual"
                      : ""}{" "}
                    encontrada
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((transaction: Transaction) => (
                  <tr
                    key={transaction.id || Math.random()}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-2 sm:px-4 py-2 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          transaction.transaction_type === "Receita"
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {transaction.transaction_type}
                      </span>
                    </td>
                    <td className="px-2 sm:px-4 py-2 text-xs text-gray-900">
                      {transaction.category}
                    </td>
                    <td className="px-2 sm:px-4 py-2 text-xs font-medium text-gray-900">
                      {transaction.amount}
                    </td>
                    <td
                      className="px-2 sm:px-4 py-2 text-xs text-gray-900 max-w-xs truncate"
                      title={transaction.description}
                    >
                      {transaction.description || "Sem descrição"}
                    </td>
                    <td className="px-2 sm:px-4 py-2 text-xs text-gray-500">
                      {new Date(
                        transaction.transaction_date
                      ).toLocaleDateString("pt-BR")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <style jsx global>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
        `}</style>
      </CardContent>

      {/* Modals */}
      <AdicionarTransacaoModal
        isOpen={isAddTransactionModalOpen}
        onClose={() => setIsAddTransactionModalOpen(false)}
        onSuccess={() => {
          // Recarregar transações manuais
          const fetchTransactions = async () => {
            try {
              const data = await financeiroService.getTransactions();
              setManualTransactions(data || []);
            } catch (error) {
              console.error("Erro ao recarregar transações:", error);
            }
          };
          fetchTransactions();

          // Trigger refresh para atualizar os cards
          triggerRefresh();
        }}
      />

      <DeletarTransacaoModal
        isOpen={isDeleteTransactionModalOpen}
        onClose={() => {
          setIsDeleteTransactionModalOpen(false);
          setTransactionToDelete(null);
        }}
        onConfirm={handleDeleteTransaction}
        transaction={transactionToDelete}
        isLoading={isDeleting}
      />

      <ConfiguracoesFinanceiroModal
        isOpen={isConfiguracoesModalOpen}
        onClose={() => setIsConfiguracoesModalOpen(false)}
        deletedAutoTransactionsCount={deletedAutoTransactions.size}
        onRestoreAutoTransactions={handleRestoreAutoTransactions}
        onClearAllDeleted={handleClearAllDeleted}
      />
    </Card>
  );
}