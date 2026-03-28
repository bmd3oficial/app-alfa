"use client";

import React from "react";
import TransacoesFinanceiroPage from "./transacoes-financeiro";
import { FinanceiroProvider } from "@/context/FinanceiroContext";

export default function TransacoesPage() {
  return (
    <>
      {/* Page Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Transações</h2>
        <p className="text-gray-300 text-sm mt-1">Visualize o histórico de transações financeiras</p>
      </div>
      
      <FinanceiroProvider>
        <TransacoesFinanceiroPage searchTerm="" />
      </FinanceiroProvider>
    </>
  );
}