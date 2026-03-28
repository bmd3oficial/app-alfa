import React from 'react';
import { financeiroService } from './api';

export interface AutoTransaction {
  id: string;
  transaction_type: 'Receita' | 'Despesa';
  category: string;
  cost_center: string;
  amount: string;
  description: string;
  date: string;
  source_type: 'medicao' | 'ocorrencia' | 'manual';
  source_id?: string;
  auto_generated: boolean;
}

// Hook para usar transações automáticas
export const useAutoTransactions = () => {
  const [autoTransactions, setAutoTransactions] = React.useState<AutoTransaction[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadAutoTransactions = async () => {
      try {
        setLoading(true);
        const accounts = await financeiroService.getContas({});
        const transactions = accounts.map((acc: { id: number; transaction_type: string; category?: string; cost_center?: string; value: number; description?: string; due_date: string }) => ({
          id: acc.id.toString(),
          transaction_type: acc.transaction_type,
          category: acc.category,
          cost_center: acc.cost_center,
          amount: acc.value,
          description: acc.description,
          date: acc.due_date,
          source_type: 'manual',
          source_id: acc.id.toString(),
          auto_generated: true,
        }));
        setAutoTransactions(transactions);
      } catch (error) {
        console.error('Erro ao carregar transações automáticas:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAutoTransactions();
  }, []);

  return { autoTransactions, loading, refresh: () => window.location.reload() };
};