'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FileText, X } from 'lucide-react'
import { contractsAPI, Contract } from '@/lib/contracts'
import { toast } from 'sonner'

interface ContractVisualizerProps {
  contractId?: number
  fornecedorId?: number
  onClose: () => void
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
};

export default function ContractVisualizer({ 
  contractId, 
  fornecedorId, 
  onClose 
}: ContractVisualizerProps) {
  const [contract, setContract] = useState<Contract | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Component mounted
  }, []);

  const loadContract = useCallback(async () => {
    setLoading(true)
    try {
      if (contractId) {
        // Load specific contract by ID
        const contractData = await contractsAPI.getContract(contractId)
        setContract(contractData)
      } else if (fornecedorId) {
        // Load first contract for fornecedor
        const contracts = await contractsAPI.getContracts({ client_id: fornecedorId })
        if (contracts.length > 0) {
          setContract(contracts[0])
        } else {
          toast.error('Nenhum contrato encontrado para este fornecedor')
        }
      }
    } catch (error) {
      console.error('Erro ao carregar contrato:', error)
      toast.error('Erro ao carregar dados do contrato')
    } finally {
      setLoading(false)
    }
  }, [contractId, fornecedorId])

  useEffect(() => {
    if (contractId || fornecedorId) {
      loadContract()
    }
  }, [contractId, fornecedorId, loadContract])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Ativo':
        return 'bg-green-100 text-green-800'
      case 'Inativo':
        return 'bg-red-100 text-red-800'
      case 'Pendente':
        return 'bg-yellow-100 text-yellow-800'
      case 'Expirado':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">
              Contrato #{contract?.id}: {contract?.title || 'Carregando...'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <ScrollArea className="max-h-[calc(90vh-120px)]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FD0544]"></div>
            </div>
          ) : contract ? (
            <motion.div
              className="space-y-6"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {/* Contract Selection Filters */}
              <motion.div variants={itemVariants} className="flex gap-3">
                <Button variant="outline" className="flex items-center gap-2 border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544] hover:text-white">
                  Contrato atual
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </Button>
                <Button variant="outline" className="flex items-center gap-2 border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544] hover:text-white">
                  Selecione um período
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </Button>
              </motion.div>
              {/* Contract Progress */}
              <motion.div variants={itemVariants}>
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Progresso do contrato</h3>
                  <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                    <div 
                      className="bg-[#FD0544] h-3 rounded-full transition-all duration-300"
                      style={{ width: `${contract.progress_percentage || 75}%` }}
                    ></div>
                  </div>
                  <p className="text-[#FD0544] font-medium">{contract.progress_percentage || 75}% completo</p>
                </div>
              </motion.div>

              {/* Balance */}
              <motion.div variants={itemVariants}>
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Saldo</h3>
                  <div className="flex items-center gap-3 mb-3">
                    <Button variant="outline" size="sm" className="border-gray-300">
                      Toneladas
                      <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </Button>
                    <Button variant="outline" size="sm" className="border-gray-300">
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5z" />
                      </svg>
                      0 notificações
                    </Button>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">
                    {contract.consumed_quantity || 3.26} de {contract.total_quantity || 25} ton
                  </p>
                </div>
              </motion.div>

              {/* Contract Data */}
              <motion.div variants={itemVariants}>
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Dados do contrato</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Duração</p>
                      <p className="text-sm text-gray-900">
                        {formatDate(contract.start_date)} até {formatDate(contract.end_date)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Status</p>
                      <Badge className={getStatusColor(contract.status)}>
                        {contract.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              </motion.div>



              {/* Attachments */}
              <motion.div variants={itemVariants}>
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Anexos</h3>
                  <Button 
                    variant="outline" 
                    className="border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544] hover:text-white"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    Anexar arquivos
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          ) : (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Nenhum contrato encontrado</p>
            </div>
          )}
        </ScrollArea>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          {contract && (
            <Button className="bg-[#FD0544] hover:bg-[#e8004c]">
              Editar Contrato
            </Button>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}