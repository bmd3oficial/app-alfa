"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { X, FileText, Calendar, DollarSign, TrendingUp } from "lucide-react"
import { financeiroService } from "@/lib/api"

interface DetalhesContratosModalProps {
  isOpen: boolean
  onClose: () => void
}

interface ContractDetail {
  id: string
  client: string
  value: number
  startDate: string
  endDate: string
  status: string
  type: string
  description?: string
}

export default function DetalhesContratosModal({ isOpen, onClose }: DetalhesContratosModalProps) {
  const [loading, setLoading] = useState(true)
  const [contracts, setContracts] = useState<ContractDetail[]>([])
  const [totalValue, setTotalValue] = useState(0)
  const [activeContracts, setActiveContracts] = useState(0)

  useEffect(() => {
    if (isOpen) {
      fetchContractDetails()
    }
  }, [isOpen])

  const fetchContractDetails = async () => {
    try {
      setLoading(true)
      
      // Buscar transações para simular contratos baseados em dados reais
      const transactions = await financeiroService.getTransactions()
      
      // Processar transações como contratos
      const contractsFromTransactions = transactions
        .filter((t: { transaction_type: string }) => t.transaction_type === 'Receita')
        .map((transaction: { description?: string; amount: string; created_at?: string; date?: string; category?: string }, index: number) => ({
          id: `contract-${index + 1}`,
          client: transaction.description || `Cliente ${index + 1}`,
          value: parseFloat(transaction.amount.replace(/[R$.,\s]/g, '').replace(',', '.')) || 0,
          startDate: transaction.created_at || transaction.date || new Date().toISOString(),
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 ano depois
          status: Math.random() > 0.3 ? 'Ativo' : 'Pendente',
          type: transaction.category || 'Contrato de Serviço',
          description: `Contrato baseado em ${transaction.category || 'serviços'}`
        }))

      setContracts(contractsFromTransactions)
      
      // Calcular estatísticas
      const total = contractsFromTransactions.reduce((sum: number, contract: { value: number }) => sum + contract.value, 0)
      const active = contractsFromTransactions.filter((c: { status: string }) => c.status === 'Ativo').length
      
      setTotalValue(total)
      setActiveContracts(active)
    } catch (error) {
      console.error('Erro ao carregar detalhes dos contratos:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Ativo': return 'text-green-600 bg-green-100'
      case 'Pendente': return 'text-yellow-600 bg-yellow-100'
      case 'Expirado': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-4xl max-h-[90vh] p-0 bg-white rounded-2xl overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-[#333333] flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-500" />
              Detalhes dos Contratos
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 rounded-full hover:bg-gray-100"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

                    <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)] scrollbar-hide">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600">Carregando contratos...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Resumo */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-3">
                    <DollarSign className="h-8 w-8 text-blue-600" />
                    <div>
                      <p className="text-sm text-blue-600 font-medium">Valor Total</p>
                      <p className="text-xl font-bold text-blue-800">{formatCurrency(totalValue)}</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-8 w-8 text-green-600" />
                    <div>
                      <p className="text-sm text-green-600 font-medium">Contratos Ativos</p>
                      <p className="text-xl font-bold text-green-800">{activeContracts}</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-gray-600" />
                    <div>
                      <p className="text-sm text-gray-600 font-medium">Total de Contratos</p>
                      <p className="text-xl font-bold text-gray-800">{contracts.length}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lista de Contratos */}
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Lista de Contratos</h3>
                
                {contracts.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600">Nenhum contrato encontrado</p>
                  </div>
                ) : (
                  contracts.map((contract) => (
                    <div key={contract.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-blue-300 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-semibold text-gray-800">{contract.client}</h4>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(contract.status)}`}>
                              {contract.status}
                            </span>
                          </div>
                          
                          <p className="text-sm text-gray-600 mb-2">{contract.description}</p>
                          
                          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {formatDate(contract.startDate)}
                            </span>
                            <span>Tipo: {contract.type}</span>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <p className="text-lg font-bold text-green-600">{formatCurrency(contract.value)}</p>
                          <p className="text-sm text-gray-500">Valor do contrato</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}