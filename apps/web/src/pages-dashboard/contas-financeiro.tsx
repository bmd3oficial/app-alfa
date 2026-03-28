"use client";

import React, { useState } from "react";
import TabelaContas from "@/components/financeiro/tabela-contas";
import NovaContaForm from "@/components/financeiro/novaconta";

interface Account {
  id: number;
  transaction_type: string;
  responsible: string;
  value: string;
  due_date: string;
  provider: string;
  account_type: string;
  status: string;
  description?: string;
  payment_method?: string;
  reference_number?: string;
  created_at: string;
  updated_at?: string;
  paid_at?: string;
}

interface ContasFinanceiroPageProps {
  searchTerm?: string;
}

export default function ContasFinanceiroPage({ searchTerm = "" }: ContasFinanceiroPageProps) {
  const [tab, setTab] = useState<"pagar" | "receber">("pagar");
  const [isNovaContaOpen, setIsNovaContaOpen] = useState(false);
  const [contaParaEditar, setContaParaEditar] = useState<Account | undefined>(undefined);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleNovaContaClick = () => {
    setIsNovaContaOpen(true);
    setContaParaEditar(undefined);
  };

  const handleEditarConta = (account: Account) => {
    setContaParaEditar(account);
    setIsNovaContaOpen(true);
  };

  const handleNovaContaSuccess = () => {
    // Força o recarregamento da tabela
    setRefreshKey(prev => prev + 1);
  };

  const handleCloseModal = () => {
    setIsNovaContaOpen(false);
    setContaParaEditar(undefined);
  };

  return (
    <>
      <TabelaContas 
        key={refreshKey}
        tab={tab} 
        onNovaContaClick={handleNovaContaClick}
        onTabChange={setTab}
        searchTerm={searchTerm}
        onEditConta={handleEditarConta}
      />

      {isNovaContaOpen && (
        <NovaContaForm 
          isOpen={isNovaContaOpen} 
          onClose={handleCloseModal} 
          onSuccess={handleNovaContaSuccess}
          accountType={tab}
          account={contaParaEditar}
        />
      )}
    </>
  );
} 