"use client";

import { Card, CardContent } from "@/components/ui/card";
import {
  ClipboardList,
  Eye,
  EyeOff,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { useState, useEffect } from "react";
import { financeiroService } from "@/lib/api";
import { useFinanceiro } from "@/context/FinanceiroContext";

interface ReceitaData {
  receitaPrevista: number;
  receitaRealizada: number;
  variacaoPercentual: number;
  isPositive: boolean;
}

interface ReceitaItem {
  id: number;
  value: number;
  date: string;
  type: string;
  transaction_type: string;
  status?: string;
}

export default function CardReceita() {
  const [isVisible, setIsVisible] = useState(true);
  const [loading, setLoading] = useState(true);
  const [receitaData, setReceitaData] = useState<ReceitaData>({
    receitaPrevista: 0,
    receitaRealizada: 0,
    variacaoPercentual: 0,
    isPositive: true,
  });
  const { deletedAutoTransactions, refreshTrigger } = useFinanceiro();

  const toggleVisibility = () => {
    setIsVisible(!isVisible);
  };

  useEffect(() => {
    const fetchReceitaData = async () => {
      try {
        // Buscar todas as movimentações financeiras (contas + transações)
        const [contas, transacoes] = await Promise.all([
          financeiroService.getContas({ account_type: "receber" }),
          financeiroService.getTransactions(),
        ]);

        // Unificar todas as movimentações de receita
        const todasReceitas: ReceitaItem[] = [
          // Contas a receber (automáticas)
          ...contas
            .filter(
              (conta: {
                id: number;
                value: number;
                due_date?: string;
                created_at: string;
              }) => !deletedAutoTransactions.has(conta.id.toString())
            )
            .map(
              (conta: {
                id: number;
                value: number;
                due_date?: string;
                created_at: string;
              }) => ({
                id: conta.id,
                value: conta.value,
                date: conta.due_date || conta.created_at,
                type: "conta",
                transaction_type: "Receita", // Contas a receber são sempre receita
                status: "Em Aberto", // Contas a receber são sempre 'Em Aberto'
              })
            ),
          // Transações manuais de receita
          ...transacoes
            .filter(
              (transacao: {
                transaction_type: string;
                amount: number;
                transaction_date?: string;
                created_at: string;
              }) => transacao.transaction_type === "Receita"
            )
            .map(
              (transacao: {
                id: number;
                amount: number;
                transaction_date?: string;
                created_at: string;
                transaction_type: string;
              }) => ({
                id: transacao.id,
                value: transacao.amount,
                date: transacao.transaction_date || transacao.created_at,
                type: "transacao",
                transaction_type: transacao.transaction_type,
                status: transacao.status || "Em Aberto", // Adicionar o status da transação, padrão 'Em Aberto' se não houver
              })
            ),
        ];

        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const lastMonthYear =
          currentMonth === 0 ? currentYear - 1 : currentYear;

        const currentMonthReceitasPrevistas = todasReceitas.filter(
          (item: ReceitaItem) => {
            const itemDate = new Date(item.date || new Date().toISOString());
            return (
              itemDate.getMonth() === currentMonth &&
              itemDate.getFullYear() === currentYear &&
              item.status === "Em Aberto"
            );
          }
        );

        const currentMonthReceitasRealizadas = todasReceitas.filter(
          (item: ReceitaItem) => {
            const itemDate = new Date(item.date || new Date().toISOString());
            return (
              itemDate.getMonth() === currentMonth &&
              itemDate.getFullYear() === currentYear &&
              item.status === "Paga"
            );
          }
        );

        // Filtrar receitas do mês anterior para comparação (apenas realizadas)
        const lastMonthReceitasRealizadas = todasReceitas.filter(
          (item: ReceitaItem) => {
            const itemDate = new Date(item.date || new Date().toISOString());
            return (
              itemDate.getMonth() === lastMonth &&
              itemDate.getFullYear() === lastMonthYear &&
              item.status === "Paga"
            );
          }
        );

        const receitaPrevista = currentMonthReceitasPrevistas.reduce(
          (total: number, item: ReceitaItem) => {
            const amount = parseFloat(String(item.value) || "0");
            return total + amount;
          },
          0
        );

        const receitaRealizada = currentMonthReceitasRealizadas.reduce(
          (total: number, item: ReceitaItem) => {
            const amount = parseFloat(String(item.value) || "0");
            return total + amount;
          },
          0
        );

        const receitaAnterior = lastMonthReceitasRealizadas.reduce(
          (total: number, item: ReceitaItem) => {
            const amount = parseFloat(String(item.value) || "0");
            return total + amount;
          },
          0
        );

        // Calcular variação percentual com base na receita realizada
        let variacaoPercentual = 0;
        if (receitaAnterior > 0) {
          variacaoPercentual =
            ((receitaRealizada - receitaAnterior) / receitaAnterior) * 100;
        } else if (receitaRealizada > 0) {
          variacaoPercentual = 100; // Se não havia receita anterior e agora há
        }

        setReceitaData({
          receitaPrevista,
          receitaRealizada,
          variacaoPercentual: Math.abs(variacaoPercentual),
          isPositive: variacaoPercentual >= 0,
        });
      } catch (error) {
        console.error("Erro ao carregar receita:", error);
        // Manter dados padrão em caso de erro
        setReceitaData({
          receitaPrevista: 0,
          receitaRealizada: 0,
          variacaoPercentual: 0,
          isPositive: true,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchReceitaData();
  }, [deletedAutoTransactions, refreshTrigger]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Card className="bg-white h-full">
      <CardContent className="p-3 sm:p-4 flex flex-col justify-between h-full">
        {/* HEADER */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ClipboardList
            className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-pink-500"
            aria-hidden="true"
          />
          <h3 className="text-sm sm:text-base font-semibold text-gray-800">
            Receitas do mês
          </h3>
        </div>

        {/* VALORES PREVISTO E REALIZADO */}
        <div className="flex items-center justify-around gap-1.5 sm:gap-2 mt-6 mb-6">
          {/* Previsto */}
          <div className="text-center">
            <h4 className="text-sm sm:text-base font-semibold text-gray-500">Previsto</h4>
            <span className="text-2xl sm:text-3xl font-bold text-gray-900 leading-none">
              {loading
                ? "..."
                : isVisible
                ? formatCurrency(receitaData.receitaPrevista)
                : "•••••••••"}
            </span>
          </div>

          {/* Realizado */}
          <div className="text-center">
            <h4 className="text-sm sm:text-base font-semibold text-gray-500">Realizado</h4>
            <span className="text-2xl sm:text-3xl font-bold text-green-600 leading-none">
              {loading
                ? "..."
                : isVisible
                ? formatCurrency(receitaData.receitaRealizada)
                : "•••••••••"}
            </span>
          </div>
        </div>

        {/* VARIAÇÃO MENSAL */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            className={`flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 rounded-full ${
              receitaData.isPositive ? "bg-green-100" : "bg-red-100"
            }`}
            aria-label={`${
              receitaData.isPositive ? "+" : ""
            }${receitaData.variacaoPercentual.toFixed(1)}% que no último mês`}
          >
            {receitaData.isPositive ? (
              <TrendingUp
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 ${
                  receitaData.isPositive ? "text-green-600" : "text-red-600"
                }`}
                aria-hidden="true"
              />
            ) : (
              <TrendingDown
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 ${
                  receitaData.isPositive ? "text-green-600" : "text-red-600"
                }`}
                aria-hidden="true"
              />
            )}
          </div>
          <span
            className={`text-xs sm:text-sm font-semibold ${
              receitaData.isPositive ? "text-green-600" : "text-red-600"
            }`}
          >
            {loading
              ? "..."
              : `${
                  receitaData.isPositive ? "+" : "-"
                }${receitaData.variacaoPercentual.toFixed(1)}%`}
          </span>
          <span className="text-xs sm:text-sm text-gray-600">
            que no último mês
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
