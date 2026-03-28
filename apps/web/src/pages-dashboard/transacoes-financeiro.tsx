"use client";

import React from "react";
import CardEntradas from "@/components/financeiro/card-entradas";
import CardSaidas from "@/components/financeiro/card-saidas";
import CardReceita from "@/components/financeiro/card-receita";
import CardTransacoes from "@/components/financeiro/card-transacoes";
import CardResumoGeral from "@/components/financeiro/card-resumo-geral";

interface TransacoesFinanceiroPageProps {
  searchTerm?: string;
}

export default function TransacoesFinanceiroPage({ searchTerm = "" }: TransacoesFinanceiroPageProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-4 p-2 sm:p-4">
      {/* Gráfico de Entradas */}
      <div className="w-full">
        <CardEntradas />
      </div>

      {/* Gráfico de Saídas */}
      <div className="w-full">
        <CardSaidas />
      </div>

      {/* Receita Atual */}
      <div className="w-full sm:col-span-2 xl:col-span-1">
        <CardReceita />
      </div>

      {/* Tabela de transações */}
      <div className="w-full sm:col-span-2 xl:col-span-2">
        <CardTransacoes searchTerm={searchTerm} />
      </div>

      {/* Resumo geral */}
      <div className="w-full sm:col-span-2 xl:col-span-1">
        <CardResumoGeral />
      </div>
    </div>
  );
} 