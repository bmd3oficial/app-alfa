"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { X, TrendingUp, TrendingDown, DollarSign, BarChart3 } from "lucide-react"
import { financeiroService } from "@/lib/api"
import { Transaction } from "@/lib/dashboard"

interface DetalhesFinanceiroModalProps {
  isOpen: boolean
  onClose: () => void
}

interface FinancialData {
  totalReceita: number
  totalDespesa: number
  lucroLiquido: number
  margemLucro: number
  transacoesReceita: number
  transacoesDespesa: number
  receitaPorCategoria: Record<string, number>
  despesaPorCategoria: Record<string, number>
}

export default function DetalhesFinanceiroModal({ isOpen, onClose }: DetalhesFinanceiroModalProps) {
  const [loading, setLoading] = useState(true)
  const [financialData, setFinancialData] = useState<FinancialData>({
    totalReceita: 0,
    totalDespesa: 0,
    lucroLiquido: 0,
    margemLucro: 0,
    transacoesReceita: 0,
    transacoesDespesa: 0,
    receitaPorCategoria: {},
    despesaPorCategoria: {}
  })

  useEffect(() => {
    if (isOpen) {
      fetchFinancialDetails()
    }
  }, [isOpen])

  const fetchFinancialDetails = async () => {
    try {
      setLoading(true)
      
      const transactions = await financeiroService.getTransactions()
      
      const receitas = transactions.filter((t: Transaction) => t.transaction_type === 'Receita')
      const despesas = transactions.filter((t: Transaction) => t.transaction_type === 'Despesa')
      
      const totalReceita = receitas.reduce((sum: number, t: Transaction) => {
        const amount = parseFloat(t.amount.replace(/[R$.,\s]/g, '').replace(',', '.')) || 0
        return sum + amount
      }, 0)
      
      const totalDespesa = despesas.reduce((sum: number, t: Transaction) => {
        const amount = parseFloat(t.amount.replace(/[R$.,\s]/g, '').replace(',', '.')) || 0
        return sum + amount
      }, 0)
      
      const lucroLiquido = totalReceita - totalDespesa
      const margemLucro = totalReceita > 0 ? (lucroLiquido / totalReceita) * 100 : 0
      
      const receitaPorCategoria = receitas.reduce((acc: Record<string, number>, t: Transaction) => {
        const category = t.category || 'Outros'
        const amount = parseFloat(t.amount.replace(/[R$.,\s]/g, '').replace(',', '.')) || 0
        acc[category] = (acc[category] || 0) + amount
        return acc
      }, {} as Record<string, number>)
      
      const despesaPorCategoria = despesas.reduce((acc: Record<string, number>, t: Transaction) => {
        const category = t.category || 'Outros'
        const amount = parseFloat(t.amount.replace(/[R$.,\s]/g, '').replace(',', '.')) || 0
        acc[category] = (acc[category] || 0) + amount
        return acc
      }, {} as Record<string, number>)
      
      setFinancialData({
        totalReceita,
        totalDespesa,
        lucroLiquido,
        margemLucro,
        transacoesReceita: receitas.length,
        transacoesDespesa: despesas.length,
        receitaPorCategoria,
        despesaPorCategoria
      })
    } catch (error) {
      console.error('Erro ao carregar detalhes financeiros:', error)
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

  const formatPercentage = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-4xl max-h-[90vh] p-0 bg-white rounded-2xl overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-[#333333] flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-green-500" aria-hidden="true" />
              Detalhes Financeiros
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
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-4"></div>
                <p className="text-gray-600">Carregando dados financeiros...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Resumo Principal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-green-50 p-4 rounded-lg border border-green-200 shadow-sm">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-8 w-8 text-green-600" aria-hidden="true" />
                    <div>
                      <p className="text-sm text-green-600 font-medium">Total Receitas</p>
                      <p className="text-xl font-bold text-green-800">{formatCurrency(financialData.totalReceita)}</p>
                      <p className="text-sm text-green-600">{financialData.transacoesReceita} transações</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-red-50 p-4 rounded-lg border border-red-200 shadow-sm">
                  <div className="flex items-center gap-3">
                    <TrendingDown className="h-8 w-8 text-red-600" aria-hidden="true" />
                    <div>
                      <p className="text-sm text-red-600 font-medium">Total Despesas</p>
                      <p className="text-xl font-bold text-red-800">{formatCurrency(financialData.totalDespesa)}</p>
                      <p className="text-sm text-red-600">{financialData.transacoesDespesa} transações</p>
                    </div>
                  </div>
                </div>
                
                <div className={`p-4 rounded-lg border shadow-sm ${
                  financialData.lucroLiquido >= 0 
                    ? 'bg-blue-50 border-blue-200' 
                    : 'bg-orange-50 border-orange-200'
                }`}>
                  <div className="flex items-center gap-3">
                    <DollarSign className={`h-1 w-8 ${
                      financialData.lucroLiquido >= 0 ? 'text-blue-600' : 'text-orange-600'
                    }`} aria-hidden="true" />
                    <div>
                      <p className={`text-sm font-medium ${
                        financialData.lucroLiquido >= 0 ? 'text-blue-600' : 'text-orange-600'
                      }`}>Lucro Líquido</p>
                      <p className={`text-xl font-bold ${
                        financialData.lucroLiquido >= 0 ? 'text-blue-800' : 'text-orange-800'
                      }`}>{formatCurrency(financialData.lucroLiquido)}</p>
                    </div>
                  </div>
                </div>
                
                <div className={`p-4 rounded-lg border shadow-sm ${
                  financialData.margemLucro >= 0 
                    ? 'bg-purple-50 border-purple-200' 
                    : 'bg-yellow-50 border-yellow-200'
                }`}>
                  <div className="flex items-center gap-3">
                    <BarChart3 className={`h-8 w-8 ${
                      financialData.margemLucro >= 0 ? 'text-purple-600' : 'text-yellow-600'
                    }`} aria-hidden="true" />
                    <div>
                      <p className={`text-sm font-medium ${
                        financialData.margemLucro >= 0 ? 'text-purple-600' : 'text-yellow-600'
                      }`}>Margem de Lucro</p>
                      <p className={`text-xl font-bold ${
                        financialData.margemLucro >= 0 ? 'text-purple-800' : 'text-yellow-800'
                      }`}>{formatPercentage(financialData.margemLucro)}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Receitas e Despesas por Categoria */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-green-50 rounded-lg p-4 border border-green-200 shadow-sm">
                  <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" aria-hidden="true" />
                    Receitas por Categoria
                  </h3>
                  {Object.keys(financialData.receitaPorCategoria).length === 0 ? (
                    <p className="text-green-600 text-sm">Nenhuma receita encontrada</p>
                  ) : (
                    <div className="space-y-3">
                      {Object.entries(financialData.receitaPorCategoria)
                        .sort(([,a], [,b]) => b - a)
                        .map(([category, amount]) => (
                          <div key={category} className="flex items-center justify-between gap-2">
                            <span className="text-sm text-green-700 font-medium truncate max-w-[60%]">{category}</span>
                            <span className="text-sm font-bold text-green-800 shrink-0">{formatCurrency(amount)}</span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div className="bg-red-50 rounded-lg p-4 border border-red-200 shadow-sm">
                  <h3 className="text-lg font-semibold text-red-800 mb-4 flex items-center gap-2">
                    <TrendingDown className="h-5 w-5" aria-hidden="true" />
                    Despesas por Categoria
                  </h3>
                  {Object.keys(financialData.despesaPorCategoria).length === 0 ? (
                    <p className="text-red-600 text-sm">Nenhuma despesa encontrada</p>
                  ) : (
                    <div className="space-y-3">
                      {Object.entries(financialData.despesaPorCategoria)
                        .sort(([,a], [,b]) => b - a)
                        .map(([category, amount]) => (
                          <div key={category} className="flex items-center justify-between gap-2">
                            <span className="text-sm text-red-700 font-medium truncate max-w-[60%]">{category}</span>
                            <span className="text-sm font-bold text-red-800 shrink-0">{formatCurrency(amount)}</span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}