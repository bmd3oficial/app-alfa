"use client";

import { Card, CardContent } from "@/components/ui/card";
import { ResponsivePie } from "@nivo/pie";
import { BarChart } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { financeiroService } from "../../lib/api";
import { useFinanceiro } from "../../context/FinanceiroContext";

interface TransactionData {
  id: string;
  label: string;
  value: number;
  color: string;
}

interface SaidaItem {
  id: number;
  value: number;
  category: string;
  type: string;
  date: string;
}

// Componente genérico de item de legenda
function LegendItem({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="flex items-center gap-2 truncate">
      <span
        className="w-3 h-3 rounded-full flex-shrink-0"
        style={{ backgroundColor: color }}
      />
      <span className="text-sm flex-1 truncate font-medium">{label}</span>
      <span className="text-sm font-semibold">
        {new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL'
        }).format(value)}
      </span>
    </div>
  );
}

export default function CardSaidas() {
  const [loading, setLoading] = useState(true);
  const [saidasData, setSaidasData] = useState<TransactionData[]>([]);
  const { deletedAutoTransactions, refreshTrigger } = useFinanceiro();

  const colors = useMemo(() => [
    "#EF4444", "#F97316", "#F59E0B", "#84CC16", "#22C55E", "#06B6D4",
    "#3B82F6", "#8B5CF6", "#EC4899", "#F43F5E", "#A855F7", "#6366F1"
  ], []);

  // Função para verificar se uma data está no mês atual
  const isCurrentMonth = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Buscar todas as movimentações de saída (contas + transações)
        const [contas, transacoes] = await Promise.all([
          financeiroService.getContas({ account_type: 'pagar' }),
          financeiroService.getTransactions()
        ]);
        
        // Unificar todas as saídas
        const todasSaidas: SaidaItem[] = [
          // Contas a pagar (automáticas)
          ...contas
            .filter((conta: { id: number; value: number; category?: string; due_date?: string }) => 
              !deletedAutoTransactions.has(conta.id.toString()) && 
              isCurrentMonth(conta.due_date || new Date().toISOString())
            )
            .map((conta: { id: number; value: number; category?: string; due_date?: string }) => ({
              id: conta.id,
              value: conta.value,
              category: conta.category || 'Outros',
              type: 'conta',
              date: conta.due_date || new Date().toISOString()
            })),
          // Transações manuais de despesa
          ...transacoes
            .filter((transacao: { transaction_type: string; amount: number; category?: string; date?: string }) => 
              transacao.transaction_type === 'Despesa' && 
              isCurrentMonth(transacao.date || new Date().toISOString())
            )
            .map((transacao: { id: number; amount: number; category?: string; date?: string }) => ({
              id: transacao.id,
              value: transacao.amount,
              category: transacao.category || 'Outros',
              type: 'transacao',
              date: transacao.date || new Date().toISOString()
            }))
        ];
        
        // Group by category and calculate totals
        const categoryData = todasSaidas.reduce((acc: Record<string, number>, item: SaidaItem) => {
          const category = item.category || 'Outros';
          const amount = parseFloat(String(item.value) || '0');
          
          if (acc[category]) {
            acc[category] += amount;
          } else {
            acc[category] = amount;
          }
          return acc;
        }, {} as Record<string, number>);

        // Convert to chart format
        const chartData = Object.entries(categoryData).map(([category, amount], index) => ({
          id: category,
          label: category,
          value: amount as number,
          color: colors[index % colors.length]
        }));

        setSaidasData(chartData.length > 0 ? chartData : [
          { id: "Sem dados", label: "Sem dados", value: 1, color: "#E5E7EB" }
        ]);
      } catch (error) {
        console.error('Erro ao carregar saídas:', error);
        setSaidasData([
          { id: "Erro", label: "Erro ao carregar", value: 1, color: "#EF4444" }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [colors, deletedAutoTransactions, refreshTrigger]);

  // Divide para manter a mesma lógica (caso queira usar slice em colunas separadas)
  const mid = Math.ceil(saidasData.length / 2);
  const firstCol = saidasData.slice(0, mid);
  const secondCol = saidasData.slice(mid);

  return (
    <Card className="bg-white h-auto">
      <CardContent className="p-4">
        <h3 className="font-semibold text-sm flex items-center gap-1 mb-4">
          <BarChart className="w-4 h-4 text-red-500" /> Vis. de Saídas (Mês Atual)
        </h3>

        {loading ? (
          <div className="flex items-center justify-center h-[220px]">
            <div className="text-gray-500">Carregando saídas...</div>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row md:h-[220px] gap-4">
            {/* ————————————————— Legenda ————————————————— */}
            <div className="w-full md:w-1/2 flex justify-center md:justify-start">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4 w-full max-w-xs">
                {[...firstCol, ...secondCol].map((item) => (
                  <LegendItem
                    key={item.id}
                    label={item.label}
                    value={item.value}
                    color={item.color}
                  />
                ))}
              </div>
            </div>

            {/* ————————————————— Gráfico ————————————————— */}
            <div className="w-full md:w-1/2 h-[180px] relative">
              <ResponsivePie
                data={saidasData}
                margin={{ top: 10, right: 10, bottom: 10, left: 10 }}
                innerRadius={0.65}
                padAngle={1}
                startAngle={-90}
                cornerRadius={3}
                activeOuterRadiusOffset={8}
                colors={{ datum: "data.color" }}
                borderWidth={0}
                enableArcLinkLabels={false}
                enableArcLabels={false}
                isInteractive={true}
                tooltip={({ datum }) => (
                  <div className="bg-white p-2 border rounded shadow text-xs">
                    <strong>{datum.label}:</strong> {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(datum.value)}
                  </div>
                )}
                role="img"
                aria-label="Distribuição de saídas"
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <div className="text-sm font-bold text-gray-800">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(saidasData.reduce((total, item) => total + item.value, 0))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}