"use client";

import React from "react";
import MetodosPagamento from "@/components/financeiro/metodos-pagamento";
import { FinanceiroProvider } from "@/context/FinanceiroContext";

export default function MetodosPage() {
  return (
    <>
      {/* Page Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Métodos de Pagamento</h2>
        <p className="text-gray-300 text-sm mt-1">Configure os métodos de pagamento disponíveis</p>
      </div>
      
      <FinanceiroProvider>
        <MetodosPagamento />
      </FinanceiroProvider>
    </>
  );
}