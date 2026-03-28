"use client";

import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Trash2 } from "lucide-react";

interface DeletarTransacaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  transaction: {
    id: string | number;
    description?: string;
    amount: string;
    transaction_type: string;
    category: string;
    source?: string;
  } | null;
  isLoading?: boolean;
}

export default function DeletarTransacaoModal({
  isOpen,
  onClose,
  onConfirm,
  transaction,
  isLoading = false
}: DeletarTransacaoModalProps) {
  if (!transaction) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="w-5 h-5" />
            Confirmar Exclusão
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            {transaction.source === 'Automática' 
              ? 'Tem certeza que deseja ocultar esta transação automática? Ela pode ser restaurada posteriormente.'
              : 'Tem certeza que deseja excluir esta transação? Esta ação não pode ser desfeita.'
            }
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">Detalhes da Transação:</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Tipo:</span>
                <span className={`font-medium ${
                  transaction.transaction_type === 'Receita' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {transaction.transaction_type}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Categoria:</span>
                <span className="font-medium text-gray-900">{transaction.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Valor:</span>
                <span className="font-medium text-gray-900">{transaction.amount}</span>
              </div>
              {transaction.description && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Descrição:</span>
                  <span className="font-medium text-gray-900 max-w-[200px] truncate" title={transaction.description}>
                    {transaction.description}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancelar
          </Button>
                      <Button
              variant="destructive"
              onClick={onConfirm}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              {isLoading 
                ? (transaction.source === 'Automática' ? "Ocultando..." : "Excluindo...") 
                : (transaction.source === 'Automática' ? "Ocultar Transação" : "Excluir Transação")
              }
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 