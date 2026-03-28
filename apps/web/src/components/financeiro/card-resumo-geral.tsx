"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building, TrendingUp, TrendingDown } from "lucide-react";
import { useState, useRef, useLayoutEffect, useEffect } from "react";
import { financeiroService } from "@/lib/api";
import { useFinanceiro } from "@/context/FinanceiroContext";
import { parametersService } from "@/lib/parametros";
import { transactionsService } from "@/lib/dashboard";

interface BankAccount {
  id: number;
  bank_name: string;
  bank_image?: string;
  account_number: string;
  agency: string;
  account_type: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  balance?: number;
  total_entradas?: number;
  total_saidas?: number;
}

export default function CardResumoGeral() {
  const [selectedPeriod, setSelectedPeriod] = useState("saldo");
  const [loading, setLoading] = useState(true);
  const [topAccounts, setTopAccounts] = useState<BankAccount[]>([]);
  const periodTabContainerRef = useRef<HTMLDivElement>(null);
  const periodTabButtonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  const [periodTabIndicatorStyle, setPeriodTabIndicatorStyle] = useState({ left: 0, width: 0 });
  
  // Context para escutar mudanças nas transações
  const { deletedAutoTransactions, refreshTrigger } = useFinanceiro();

  // Buscar dados das contas bancárias e transações
  useEffect(() => {
    const fetchBankData = async () => {
      try {
        setLoading(true);
        
        // Buscar contas bancárias ativas
        const bankAccounts = await parametersService.bankAccounts.getBankAccounts({
          is_active: true,
          limit: 100
        });

        // Buscar todas as transações
        const transactions = await transactionsService.getTransactions();

        // Calcular saldo e movimentações para cada conta
        const accountsWithBalance = bankAccounts.map(account => {
          const accountTransactions = transactions.filter(
            transaction => transaction.bank_account_id === account.id
          );

          let balance = 0;
          let total_entradas = 0;
          let total_saidas = 0;

          accountTransactions.forEach(transaction => {
            const amount = parseFloat(transaction.amount) || 0;
            
            if (transaction.transaction_type === 'Receita') {
              balance += amount;
              total_entradas += amount;
            } else if (transaction.transaction_type === 'Despesa') {
              balance -= amount;
              total_saidas += amount;
            }
          });

          return {
            ...account,
            balance,
            total_entradas,
            total_saidas
          };
        });

        // Ordenar baseado na seleção do período
        let sortedAccounts = [];
        
        if (selectedPeriod === "saldo") {
          sortedAccounts = accountsWithBalance
            .sort((a, b) => (b.balance || 0) - (a.balance || 0))
            .slice(0, 5);
        } else {
          sortedAccounts = accountsWithBalance
            .sort((a, b) => (b.total_entradas || 0) - (a.total_entradas || 0))
            .slice(0, 5);
        }

        setTopAccounts(sortedAccounts);
      } catch (error) {
        console.error('Erro ao carregar dados bancários:', error);
        setTopAccounts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBankData();
  }, [refreshTrigger, selectedPeriod]);

  const updateIndicatorPosition = (
    containerRef: React.RefObject<HTMLDivElement | null>,
    buttonRefs: React.RefObject<{ [key: string]: HTMLButtonElement | null }>,
    activeTab: string,
    setIndicatorStyle: React.Dispatch<React.SetStateAction<{ left: number; width: number }>>
  ) => {
    if (containerRef.current && buttonRefs.current[activeTab]) {
      const container = containerRef.current;
      const button = buttonRefs.current[activeTab];
      if (button) {
        const containerRect = container.getBoundingClientRect();
        const buttonRect = button.getBoundingClientRect();
        
        const relativeLeft = buttonRect.left - containerRect.left;
        const buttonWidth = buttonRect.width;
        
        const maxLeft = containerRect.width - buttonWidth;
        const safeLeft = Math.max(0, Math.min(relativeLeft, maxLeft));
        const safeWidth = Math.min(buttonWidth, containerRect.width - safeLeft);
        
        setIndicatorStyle({
          left: safeLeft,
          width: safeWidth,
        });
      }
    }
  };

  useLayoutEffect(() => {
    updateIndicatorPosition(periodTabContainerRef, periodTabButtonRefs, selectedPeriod, setPeriodTabIndicatorStyle);
  }, [selectedPeriod]);

  const formatCurrency = (value?: number) => {
    if (value === undefined || value === null) return 'R$ 0,00';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const getDisplayValue = (account: BankAccount) => {
    if (selectedPeriod === "saldo") {
      return account.balance || 0;
    } else {
      return account.total_entradas || 0;
    }
  };

  const getTrendIcon = (account: BankAccount) => {
    if (selectedPeriod === "saldo") {
      return account.balance && account.balance >= 0 ? 
        <TrendingUp className="w-3 h-3 text-green-500" /> : 
        <TrendingDown className="w-3 h-3 text-red-500" />;
    } else {
      return <TrendingUp className="w-3 h-3 text-blue-500" />;
    }
  };

  return (
    <Card className="bg-white w-full h-full">
      <CardContent className="p-2 sm:p-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 -mt-6 mb-2">
          <h3 className="font-semibold text-xs sm:text-sm flex items-center gap-1">
            <Building className="w-3 h-3 sm:w-4 sm:h-4 text-pink-500" /> 
            Top 5 Contas Bancárias
          </h3>
          <div
            ref={periodTabContainerRef}
            className="relative mt-2 sm:mt-5 flex items-center bg-gray-200 rounded-xl p-1 w-full sm:w-auto min-w-0 overflow-hidden"
          >
            <div
              className="absolute top-1 bottom-1 bg-white rounded-lg shadow-md transition-all duration-300 ease-in-out"
              style={periodTabIndicatorStyle}
            />
            <Button
              ref={(el: HTMLButtonElement | null) => { periodTabButtonRefs.current['saldo'] = el; }}
              className={`relative z-10 py-1 px-2 sm:px-3 md:px-4 bg-transparent text-xs font-medium hover:bg-transparent flex-1 sm:flex-none ${selectedPeriod === 'saldo' ? 'text-black' : 'text-gray-600'}`}
              onClick={() => setSelectedPeriod('saldo')}
            >
              <span className="hidden md:inline whitespace-nowrap">Por Saldo</span>
              <span className="md:hidden text-center">Saldo</span>
            </Button>
            <Button
              ref={(el: HTMLButtonElement | null) => { periodTabButtonRefs.current['movimentacao'] = el; }}
              className={`relative z-10 py-1 px-2 sm:px-3 md:px-4 bg-transparent text-xs font-medium hover:bg-transparent flex-1 sm:flex-none ${selectedPeriod === 'movimentacao' ? 'text-black' : 'text-gray-600'}`}
              onClick={() => setSelectedPeriod('movimentacao')}
            >
              <span className="hidden md:inline whitespace-nowrap">Por Entradas</span>
              <span className="md:hidden text-center">Entradas</span>
            </Button>
          </div>
        </div>

        <div className="h-[200px] sm:h-[250px] md:h-[280px] relative">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                <p className="text-xs text-gray-600">Carregando dados...</p>
              </div>
            </div>
          ) : topAccounts.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-gray-500">
                <p className="text-sm">Nenhuma conta bancária encontrada</p>
                <p className="text-xs">Adicione contas bancárias nos parâmetros</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 py-2 overflow-y-auto h-full">
              {topAccounts.map((account, index) => (
                <div key={account.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs font-bold text-blue-600">
                      {index + 1}
                    </div>
                    
                    {account.bank_image && (
                      <img 
                        src={account.bank_image} 
                        alt={account.bank_name}
                        className="w-6 h-6 rounded object-contain bg-white border"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {account.bank_name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {account.account_number} • {account.account_type}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right ml-2">
                    <div className="flex items-center gap-1 justify-end">
                      {getTrendIcon(account)}
                      <p className={`text-sm font-semibold ${
                        selectedPeriod === 'saldo' && (account.balance || 0) < 0 ? 'text-red-600' : 'text-gray-800'
                      }`}>
                        {formatCurrency(getDisplayValue(account))}
                      </p>
                    </div>
                    
                    {selectedPeriod === 'saldo' && account.total_entradas && (
                      <p className="text-xs text-gray-500 mt-1">
                        Entradas: {formatCurrency(account.total_entradas)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <style jsx global>{`
          .scrollbar-hide::-webkit-scrollbar { display: none; }
        `}</style>
      </CardContent>
    </Card>
  );
}