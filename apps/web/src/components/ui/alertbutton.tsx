// components/ui/alert-button.tsx
'use client'

import { useState, useEffect } from 'react'
import { FaBell } from "react-icons/fa"
import { contractsAPI, Contract } from '@/lib/contracts'
import { toast } from 'sonner'

interface AlertButtonProps {
  className?: string
  daysAhead?: number
  onContractClick?: (contractId: number) => void
}

export function AlertButton({ 
  className = '', 
  daysAhead = 30,
  onContractClick 
}: AlertButtonProps) {
  const [showAlerts, setShowAlerts] = useState(false)
  const [expiringContracts, setExpiringContracts] = useState<Contract[]>([])
  const [loading, setLoading] = useState(false)

  const loadExpiringContracts = async () => {
    setLoading(true)
    try {
      const contracts = await contractsAPI.getExpiringContracts(daysAhead)
      setExpiringContracts(contracts)
    } catch (error) {
      console.error('Erro ao carregar contratos próximos do vencimento:', error)
      toast.error('Erro ao carregar alertas de vencimento')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Carregar contratos quando o componente for montado
    loadExpiringContracts()
  }, [daysAhead])

  const toggleAlerts = () => {
    setShowAlerts(!showAlerts)
    if (!showAlerts) {
      // Recarregar contratos quando abrir o popover
      loadExpiringContracts()
    }
  }

  const handleContractClick = (contractId: number) => {
    setShowAlerts(false)
    if (onContractClick) {
      onContractClick(contractId)
    }
  }

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        onClick={toggleAlerts}
        className="relative p-2 rounded-full bg-gray-200 hover:bg-gray-300 transition-colors"
        aria-label="Alertas de contratos"
      >
        <FaBell className="text-gray-700 text-lg" />
        {expiringContracts.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
            {expiringContracts.length > 99 ? '99+' : expiringContracts.length}
          </span>
        )}
      </button>

      {showAlerts && (
        <div className="absolute right-0 top-12 z-50 w-80 bg-white rounded-lg shadow-lg border border-gray-200">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h3 className="font-semibold">Alertas</h3>
            <button 
              onClick={() => setShowAlerts(false)} 
              className="text-gray-500 hover:text-gray-700"
            >
              ×
            </button>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-gray-500">
                Carregando...
              </div>
            ) : expiringContracts.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                Nenhum Alerta Encontrado
              </div>
            ) : (
              expiringContracts.map(contract => (
                <div 
                  key={contract.id} 
                  className="p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleContractClick(contract.id)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium text-sm">{contract.title}</h4>
                      <p className="text-xs text-gray-500">
                        {contract.client?.razao_social || 'Cliente não identificado'}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-amber-600 whitespace-nowrap">
                      Vence em {new Date(contract.end_date).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  {contract.contract_number && (
                    <p className="text-xs text-gray-500 mt-1">
                      Contrato: {contract.contract_number}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
          
          <div className="p-3 bg-gray-50 text-center">
            <button 
              onClick={() => setShowAlerts(false)}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}