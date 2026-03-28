"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Settings, RefreshCw, Trash2, AlertTriangle, Tag, Building2 } from "lucide-react";
import GerenciarCategoriasModal from './gerenciar-categorias-modal';
import GerenciarCentrosCustoModal from './gerenciar-centros-custo-modal';

interface ConfiguracoesFinanceiroModalProps {
  isOpen: boolean;
  onClose: () => void;
  deletedAutoTransactionsCount: number;
  onRestoreAutoTransactions: () => void;
  onClearAllDeleted: () => void;
}

export default function ConfiguracoesFinanceiroModal({
  isOpen,
  onClose,
  deletedAutoTransactionsCount,
  onRestoreAutoTransactions,
  onClearAllDeleted
}: ConfiguracoesFinanceiroModalProps) {
  const [isCategoriasModalOpen, setIsCategoriasModalOpen] = useState(false);
  const [isCentrosCustoModalOpen, setIsCentrosCustoModalOpen] = useState(false);
  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Configurações Financeiras
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              Gerencie as configurações das transações e dados financeiros.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-6">
            {/* Seção de Transações Automáticas */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                Transações Automáticas
              </h3>
              
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div className="space-y-2">
                    <p className="text-sm text-blue-800 font-medium">
                      Transações Ocultadas
                    </p>
                    <p className="text-sm text-blue-700">
                      {deletedAutoTransactionsCount > 0 
                        ? `Você tem ${deletedAutoTransactionsCount} transação(ões) automática(s) ocultada(s).`
                        : 'Nenhuma transação automática está oculta.'
                      }
                    </p>
                    {deletedAutoTransactionsCount > 0 && (
                      <p className="text-xs text-blue-600">
                        As transações automáticas podem ser restauradas a qualquer momento.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {deletedAutoTransactionsCount > 0 && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onRestoreAutoTransactions}
                    className="flex items-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Restaurar Todas ({deletedAutoTransactionsCount})
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onClearAllDeleted}
                    className="flex items-center gap-2 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                    Limpar Histórico
                  </Button>
                </div>
              )}
            </div>

            {/* Seção de Configurações Gerais */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Configurações Gerais
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Tag className="w-4 h-4 text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Categorias</p>
                      <p className="text-xs text-gray-600">Gerenciar categorias de transações</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCategoriasModalOpen(true)}
                  >
                    Gerenciar
                  </Button>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-green-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Centros de Custo</p>
                      <p className="text-xs text-gray-600">Configurar centros de custo</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCentrosCustoModalOpen(true)}
                  >
                    Gerenciar
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modais aninhados */}
      <GerenciarCategoriasModal
        isOpen={isCategoriasModalOpen}
        onClose={() => setIsCategoriasModalOpen(false)}
      />

      <GerenciarCentrosCustoModal
        isOpen={isCentrosCustoModalOpen}
        onClose={() => setIsCentrosCustoModalOpen(false)}
      />
    </>
  );
} 