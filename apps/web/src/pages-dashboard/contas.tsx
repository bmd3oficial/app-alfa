"use client";

import React from "react";
import ContasFinanceiroPage from "./contas-financeiro";
import { FinanceiroProvider } from "@/context/FinanceiroContext";

export default function ContasPage() {
  return (
    <>
      {/* Page Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">Contas</h2>
        <p className="text-gray-300 text-sm mt-1">Gerencie as contas a pagar e receber</p>
      </div>
      
      <FinanceiroProvider>
        <ContasFinanceiroPage searchTerm="" />
      </FinanceiroProvider>
    </>
  );
}