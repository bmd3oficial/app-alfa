'use client'

import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog'
import { Button } from '../ui/button'
import { Trash2, AlertTriangle } from 'lucide-react'

interface ConfirmarExclusaoModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  medicaoData?: {
    id: number
    client: string
    ticket: string
    netWeight: string
    amountToPay: string
  }
  loading?: boolean
}

export default function ConfirmarExclusaoModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  medicaoData,
  loading = false
}: ConfirmarExclusaoModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-md p-0 bg-white rounded-2xl">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold text-gray-900">
                Confirmar Exclusão
              </DialogTitle>
              <DialogDescription className="text-sm text-gray-600 mt-1">
                Esta ação não pode ser desfeita
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-6">
          {medicaoData && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h4 className="font-medium text-gray-900 mb-3">Dados da Medição:</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">ID:</span>
                  <span className="font-medium">#{medicaoData.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Cliente:</span>
                  <span className="font-medium">{medicaoData.client}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Ticket:</span>
                  <span className="font-medium">{medicaoData.ticket}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Peso:</span>
                  <span className="font-medium">{medicaoData.netWeight}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Valor:</span>
                  <span className="font-medium text-red-600">{medicaoData.amountToPay}</span>
                </div>
              </div>
            </div>
          )}

          <div className="text-center mb-6">
            <p className="text-gray-600">
              Tem certeza que deseja excluir esta medição?
              <br />
              <strong className="text-red-600">Esta ação não pode ser desfeita.</strong>
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </Button>
            <Button
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Excluindo...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Excluir
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}