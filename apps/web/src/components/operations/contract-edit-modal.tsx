'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { X, Calendar, DollarSign, FileText, Package, Users, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { contractsAPI, Contract, ContractUpdate } from '@/lib/contracts'

interface ContractEditModalProps {
  contract: Contract
  onClose: () => void
  onContractUpdated?: (contract: Contract) => void
}

export default function ContractEditModal({ 
  contract, 
  onClose, 
  onContractUpdated 
}: ContractEditModalProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<ContractUpdate>({
    title: contract.title,
    description: contract.description || '',
    contract_type: contract.contract_type || '',
    contract_number: contract.contract_number || '',
    client_id: contract.client_id,
    contract_value: contract.contract_value,
    monthly_value: contract.monthly_value,
    unit_type: contract.unit_type || '',
    total_quantity: contract.total_quantity,
    consumed_quantity: contract.consumed_quantity,
    unit_price: contract.unit_price,
    start_date: contract.start_date.split('T')[0], // Convert to YYYY-MM-DD format
    end_date: contract.end_date.split('T')[0],
    signing_date: contract.signing_date ? contract.signing_date.split('T')[0] : '',
    status: contract.status,
    progress_percentage: contract.progress_percentage,
    payment_terms: contract.payment_terms || '',
    delivery_terms: contract.delivery_terms || '',
    billing_frequency: contract.billing_frequency || '',
    observations: contract.observations || '',
    contract_conditions: contract.contract_conditions || '',
    renewal_terms: contract.renewal_terms || '',
    notification_count: contract.notification_count,
    alert_days_before_expiry: contract.alert_days_before_expiry,
    auto_renewal: contract.auto_renewal,
    renewal_period_months: contract.renewal_period_months
  })

  const handleInputChange = (field: keyof ContractUpdate, value: string | number | undefined) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title || !formData.start_date || !formData.end_date) {
      toast.error('Preencha os campos obrigatórios: Título, Data de Início e Data de Fim')
      return
    }

    if (new Date(formData.start_date!) >= new Date(formData.end_date!)) {
      toast.error('A data de início deve ser anterior à data de fim')
      return
    }

    setLoading(true)
    try {
      const updatedContract = await contractsAPI.updateContract(contract.id, formData)
      toast.success('Contrato atualizado com sucesso!')
      onContractUpdated?.(updatedContract)
      onClose()
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      console.error('Erro ao atualizar contrato:', error)
      toast.error(err.response?.data?.detail || 'Erro ao atualizar contrato')
    } finally {
      setLoading(false)
    }
  }

  const calculateProgress = () => {
    if (!formData.total_quantity || formData.total_quantity <= 0) return 0
    const consumed = formData.consumed_quantity || 0
    return Math.min(100, Math.round((consumed / formData.total_quantity) * 100))
  }

  const progressPercentage = calculateProgress()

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
        className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Editar Contrato</h2>
            <p className="text-gray-600">#{contract.contract_number || contract.id}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Informações Básicas
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Título do Contrato *</Label>
                <Input
                  id="title"
                  value={formData.title || ''}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="Ex: Contrato de Fornecimento de Material"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="contract_number">Número do Contrato</Label>
                <Input
                  id="contract_number"
                  value={formData.contract_number || ''}
                  onChange={(e) => handleInputChange('contract_number', e.target.value)}
                  placeholder="Ex: CTR-2024-001"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contract_type">Tipo de Contrato</Label>
                <Select value={formData.contract_type} onValueChange={(value) => handleInputChange('contract_type', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fornecimento">Fornecimento</SelectItem>
                    <SelectItem value="Serviço">Prestação de Serviço</SelectItem>
                    <SelectItem value="Locação">Locação</SelectItem>
                    <SelectItem value="Manutenção">Manutenção</SelectItem>
                    <SelectItem value="Outros">Outros</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Ativo">Ativo</SelectItem>
                    <SelectItem value="Inativo">Inativo</SelectItem>
                    <SelectItem value="Suspenso">Suspenso</SelectItem>
                    <SelectItem value="Encerrado">Encerrado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={formData.description || ''}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Descreva os detalhes do contrato..."
                rows={3}
              />
            </div>
          </div>

          {/* Financial Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Informações Financeiras
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contract_value">Valor Total do Contrato (R$)</Label>
                <Input
                  id="contract_value"
                  type="number"
                  step="0.01"
                  value={formData.contract_value || ''}
                  onChange={(e) => handleInputChange('contract_value', e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="0,00"
                />
              </div>
              
              <div>
                <Label htmlFor="monthly_value">Valor Mensal (R$)</Label>
                <Input
                  id="monthly_value"
                  type="number"
                  step="0.01"
                  value={formData.monthly_value || ''}
                  onChange={(e) => handleInputChange('monthly_value', e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="0,00"
                />
              </div>
            </div>
          </div>

          {/* Quantity Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
              <Package className="w-5 h-5" />
              Informações de Quantidade
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="unit_type">Unidade</Label>
                <Select value={formData.unit_type} onValueChange={(value) => handleInputChange('unit_type', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a unidade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="toneladas">Toneladas</SelectItem>
                    <SelectItem value="quilos">Quilos</SelectItem>
                    <SelectItem value="metros">Metros</SelectItem>
                    <SelectItem value="m2">Metros²</SelectItem>
                    <SelectItem value="m3">Metros³</SelectItem>
                    <SelectItem value="unidades">Unidades</SelectItem>
                    <SelectItem value="horas">Horas</SelectItem>
                    <SelectItem value="dias">Dias</SelectItem>
                    <SelectItem value="meses">Meses</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="total_quantity">Quantidade Total</Label>
                <Input
                  id="total_quantity"
                  type="number"
                  step="0.01"
                  value={formData.total_quantity || ''}
                  onChange={(e) => handleInputChange('total_quantity', e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="0"
                />
              </div>

              <div>
                <Label htmlFor="consumed_quantity">Quantidade Consumida</Label>
                <Input
                  id="consumed_quantity"
                  type="number"
                  step="0.01"
                  value={formData.consumed_quantity || ''}
                  onChange={(e) => handleInputChange('consumed_quantity', e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="0"
                />
              </div>
            </div>

            {/* Progress Preview */}
            {formData.total_quantity && formData.total_quantity > 0 && (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Progresso do Contrato
                  </span>
                  <span className="text-sm font-bold text-[#FD0544]">
                    {progressPercentage}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                  <div
                    className="bg-[#FD0544] h-3 rounded-full transition-all duration-300"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>
                <div className="text-xs text-gray-600">
                  {formData.consumed_quantity || 0} de {formData.total_quantity} {formData.unit_type}
                </div>
              </div>
            )}
          </div>

          {/* Dates */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Período do Contrato
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start_date">Data de Início *</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={formData.start_date || ''}
                  onChange={(e) => handleInputChange('start_date', e.target.value)}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="end_date">Data de Fim *</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={formData.end_date || ''}
                  onChange={(e) => handleInputChange('end_date', e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {/* Terms and Conditions */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Termos e Condições
            </h3>
            
            <div>
              <Label htmlFor="payment_terms">Condições de Pagamento</Label>
              <Textarea
                id="payment_terms"
                value={formData.payment_terms || ''}
                onChange={(e) => handleInputChange('payment_terms', e.target.value)}
                placeholder="Ex: Pagamento em 30 dias após entrega"
                rows={2}
              />
            </div>
            
            <div>
              <Label htmlFor="delivery_terms">Condições de Entrega</Label>
              <Textarea
                id="delivery_terms"
                value={formData.delivery_terms || ''}
                onChange={(e) => handleInputChange('delivery_terms', e.target.value)}
                placeholder="Ex: Entrega na sede da empresa"
                rows={2}
              />
            </div>
            
            <div>
              <Label htmlFor="observations">Observações</Label>
              <Textarea
                id="observations"
                value={formData.observations || ''}
                onChange={(e) => handleInputChange('observations', e.target.value)}
                placeholder="Observações adicionais..."
                rows={3}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-[#FD0544] hover:bg-[#e8004c] text-white"
              disabled={loading}
            >
              {loading ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}