'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { X, Plus, Edit2, Trash2, Calendar, DollarSign, Package, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { contractsAPI, Contract } from '@/lib/contracts'
import ContractAddModal from './contract-add-modal'
import ContractEditModal from './contract-edit-modal'

interface ContractsListModalProps {
  fornecedorId: number
  fornecedorName: string
  onClose: () => void
  onViewContract?: (contract: Contract) => void
}

export default function ContractsListModal({ 
  fornecedorId, 
  fornecedorName, 
  onClose,
  onViewContract
}: ContractsListModalProps) {
  const [contracts, setContracts] = useState<Contract[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingContract, setEditingContract] = useState<Contract | null>(null)

  const loadContracts = useCallback(async () => {
    try {
      setLoading(true)
      const data = await contractsAPI.getContracts({ client_id: fornecedorId })
      setContracts(data)
    } catch (error: unknown) {
      console.error('Erro ao carregar contratos:', error)
      toast.error('Erro ao carregar contratos')
    } finally {
      setLoading(false)
    }
  }, [fornecedorId])

  useEffect(() => {
    loadContracts()
  }, [loadContracts])

  const handleDeleteContract = async (contractId: number, contractTitle: string) => {
    if (!confirm(`Tem certeza que deseja excluir o contrato "${contractTitle}"?`)) {
      return
    }

    try {
      await contractsAPI.deleteContract(contractId)
      toast.success('Contrato excluído com sucesso!')
      loadContracts()
    } catch (error: unknown) {
      console.error('Erro ao excluir contrato:', error)
      toast.error('Erro ao excluir contrato')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Ativo':
        return 'bg-green-100 text-green-800'
      case 'Inativo':
        return 'bg-gray-100 text-gray-800'
      case 'Suspenso':
        return 'bg-yellow-100 text-yellow-800'
      case 'Encerrado':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatCurrency = (value?: number) => {
    if (!value) return 'N/A'
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  const calculateRemainingDays = (endDate: string) => {
    const today = new Date()
    const end = new Date(endDate)
    const diffTime = end.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  // CORREÇÃO: função fora do JSX
  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4"
      onClick={handleOverlayClick}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-2xl p-6 w-full max-w-6xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">Contratos</h2>
              <p className="text-gray-600">{fornecedorName}</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={() => setShowAddModal(true)}
                className="bg-[#FD0544] hover:bg-[#e8004c] text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Novo Contrato
              </Button>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-gray-500">Carregando contratos...</div>
            </div>
          ) : contracts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <Package className="w-16 h-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum contrato encontrado</h3>
              <p className="text-gray-500 mb-4">Este fornecedor ainda não possui contratos cadastrados.</p>
              <Button
                onClick={() => setShowAddModal(true)}
                className="bg-[#FD0544] hover:bg-[#e8004c] text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Criar Primeiro Contrato
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {contracts.map((contract) => {
                const remainingDays = calculateRemainingDays(contract.end_date)
                const isExpiringSoon = remainingDays <= 30 && remainingDays > 0
                const isExpired = remainingDays <= 0
                
                return (
                  <motion.div
                    key={contract.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
                  >
                    {/* Contract Header */}
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">{contract.title}</h3>
                        {contract.contract_number && (
                          <p className="text-sm text-gray-500">#{contract.contract_number}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(contract.status)}>
                          {contract.status}
                        </Badge>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setEditingContract(contract)}
                            className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                            title="Editar contrato"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteContract(contract.id, contract.title)}
                            className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                            title="Excluir contrato"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Contract Info */}
                    <div className="space-y-2 mb-4">
                      {contract.contract_type && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Package className="w-4 h-4 mr-2" />
                          {contract.contract_type}
                        </div>
                      )}
                      
                      <div className="flex items-center text-sm text-gray-600">
                        <Calendar className="w-4 h-4 mr-2" />
                        {formatDate(contract.start_date)} - {formatDate(contract.end_date)}
                        {isExpired && (
                          <Badge className="ml-2 bg-red-100 text-red-800 text-xs">
                            Expirado
                          </Badge>
                        )}
                        {isExpiringSoon && (
                          <Badge className="ml-2 bg-yellow-100 text-yellow-800 text-xs">
                            Expira em {remainingDays} dias
                          </Badge>
                        )}
                      </div>

                      {contract.contract_value && (
                        <div className="flex items-center text-sm text-gray-600">
                          <DollarSign className="w-4 h-4 mr-2" />
                          {formatCurrency(contract.contract_value)}
                          {contract.monthly_value && (
                            <span className="ml-1">({formatCurrency(contract.monthly_value)}/mês)</span>
                          )}
                        </div>
                      )}

                      {contract.total_quantity && (
                        <div className="flex items-center text-sm text-gray-600">
                          <TrendingUp className="w-4 h-4 mr-2" />
                          {contract.consumed_quantity || 0} / {contract.total_quantity} {contract.unit_type}
                        </div>
                      )}
                    </div>

                    {/* Progress Bar */}
                    {contract.total_quantity && contract.total_quantity > 0 && (
                      <div className="mb-4">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm text-gray-600">Progresso</span>
                          <span className="text-sm font-medium text-gray-900">
                            {contract.progress_percentage}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-[#FD0544] h-2 rounded-full transition-all duration-300"
                            style={{ width: `${contract.progress_percentage}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Description */}
                    {contract.description && (
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                        {contract.description}
                      </p>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onViewContract?.(contract)}
                        className="flex-1 text-[#FD0544] border-[#FD0544] hover:bg-[#FD0544]/10"
                      >
                        Visualizar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingContract(contract)}
                        className="flex-1"
                      >
                        Editar
                      </Button>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </motion.div>
      {/* Add Modal */}
      {showAddModal && (
        <ContractAddModal
          fornecedorId={fornecedorId}
          fornecedorName={fornecedorName}
          onClose={() => setShowAddModal(false)}
          onContractAdded={() => {
            setShowAddModal(false)
            loadContracts()
          }}
        />
      )}
      {/* Edit Modal */}
      {editingContract && (
        <ContractEditModal
          contract={editingContract}
          onClose={() => setEditingContract(null)}
          onContractUpdated={() => {
            setEditingContract(null)
            loadContracts()
          }}
        />
      )}
    </motion.div>
  )
}