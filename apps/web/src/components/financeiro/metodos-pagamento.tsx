'use client'

import { useState, useEffect } from 'react'
import { financeiroService } from '../../lib/api'
import { CreditCard, Plus, Edit, Trash2, X, Save } from 'lucide-react'
import { toast } from 'sonner'

interface PaymentMethod {
  id: number
  name: string
  type: 'pix' | 'cartao_credito' | 'cartao_debito' | 'boleto' | 'transferencia' | 'dinheiro' | 'cheque'
  description?: string
  
  // PIX específico
  pix_key?: string
  pix_key_type?: 'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria'
  
  // Cartão específico
  card_brand?: string
  card_flag?: string
  installment_limit?: number
  card_fee?: number
  
  // Boleto específico
  bank_code?: string
  agency?: string
  account_number?: string
  wallet_code?: string
  due_days?: number
  
  // Transferência específico
  bank_name?: string
  account_type?: 'corrente' | 'poupanca'
  
  // Cheque específico
  bank_info?: string
  check_limit?: number
  
  // Geral
  processing_time?: number
  minimum_value?: number
  maximum_value?: number
  daily_limit?: number
  monthly_limit?: number
  tax_percentage?: number
  fixed_fee?: number
  is_active: boolean
  created_at: string
  updated_at?: string
}

interface PaymentMethodModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  editingMethod?: PaymentMethod | null
}

function PaymentMethodModal({ isOpen, onClose, onSuccess, editingMethod }: PaymentMethodModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'pix' as PaymentMethod['type'],
    description: '',
    
    // PIX
    pix_key: '',
    pix_key_type: 'cpf' as PaymentMethod['pix_key_type'],
    
    // Cartão
    card_brand: '',
    card_flag: '',
    installment_limit: '',
    card_fee: '',
    
    // Boleto
    bank_code: '',
    agency: '',
    account_number: '',
    wallet_code: '',
    due_days: '',
    
    // Transferência
    bank_name: '',
    account_type: 'corrente' as PaymentMethod['account_type'],
    
    // Cheque
    bank_info: '',
    check_limit: '',
    
    // Geral
    processing_time: '',
    minimum_value: '',
    maximum_value: '',
    daily_limit: '',
    monthly_limit: '',
    tax_percentage: '',
    fixed_fee: '',
    is_active: true
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (editingMethod) {
      setFormData({
        name: editingMethod.name,
        type: editingMethod.type,
        description: editingMethod.description || '',
        
        // PIX
        pix_key: editingMethod.pix_key || '',
        pix_key_type: editingMethod.pix_key_type || 'cpf',
        
        // Cartão
        card_brand: editingMethod.card_brand || '',
        card_flag: editingMethod.card_flag || '',
        installment_limit: editingMethod.installment_limit?.toString() || '',
        card_fee: editingMethod.card_fee?.toString() || '',
        
        // Boleto
        bank_code: editingMethod.bank_code || '',
        agency: editingMethod.agency || '',
        account_number: editingMethod.account_number || '',
        wallet_code: editingMethod.wallet_code || '',
        due_days: editingMethod.due_days?.toString() || '',
        
        // Transferência
        bank_name: editingMethod.bank_name || '',
        account_type: editingMethod.account_type || 'corrente',
        
        // Cheque
        bank_info: editingMethod.bank_info || '',
        check_limit: editingMethod.check_limit?.toString() || '',
        
        // Geral
        processing_time: editingMethod.processing_time?.toString() || '',
        minimum_value: editingMethod.minimum_value?.toString() || '',
        maximum_value: editingMethod.maximum_value?.toString() || '',
        daily_limit: editingMethod.daily_limit?.toString() || '',
        monthly_limit: editingMethod.monthly_limit?.toString() || '',
        tax_percentage: editingMethod.tax_percentage?.toString() || '',
        fixed_fee: editingMethod.fixed_fee?.toString() || '',
        is_active: editingMethod.is_active
      })
    } else {
      setFormData({
        name: '',
        type: 'pix',
        description: '',
        
        // PIX
        pix_key: '',
        pix_key_type: 'cpf',
        
        // Cartão
        card_brand: '',
        card_flag: '',
        installment_limit: '',
        card_fee: '',
        
        // Boleto
        bank_code: '',
        agency: '',
        account_number: '',
        wallet_code: '',
        due_days: '',
        
        // Transferência
        bank_name: '',
        account_type: 'corrente',
        
        // Cheque
        bank_info: '',
        check_limit: '',
        
        // Geral
        processing_time: '',
        minimum_value: '',
        maximum_value: '',
        daily_limit: '',
        monthly_limit: '',
        tax_percentage: '',
        fixed_fee: '',
        is_active: true
      })
    }
  }, [editingMethod, isOpen])

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast.error('Nome do método é obrigatório')
      return
    }

    setLoading(true)
    try {
      const paymentMethodData: Record<string, unknown> = {
        name: formData.name.trim(),
        type: formData.type,
        description: formData.description.trim() || null,
        is_active: formData.is_active,
        
        // Campos gerais
        processing_time: formData.processing_time ? parseInt(formData.processing_time) : null,
        minimum_value: formData.minimum_value ? parseFloat(formData.minimum_value) : null,
        maximum_value: formData.maximum_value ? parseFloat(formData.maximum_value) : null,
        daily_limit: formData.daily_limit ? parseFloat(formData.daily_limit) : null,
        monthly_limit: formData.monthly_limit ? parseFloat(formData.monthly_limit) : null,
        tax_percentage: formData.tax_percentage ? parseFloat(formData.tax_percentage) : null,
        fixed_fee: formData.fixed_fee ? parseFloat(formData.fixed_fee) : null,
      }

      // Campos específicos por tipo
      if (formData.type === 'pix') {
        paymentMethodData.pix_key = formData.pix_key.trim() || null
        paymentMethodData.pix_key_type = formData.pix_key_type
      } else if (formData.type === 'cartao_credito' || formData.type === 'cartao_debito') {
        paymentMethodData.card_brand = formData.card_brand.trim() || null
        paymentMethodData.card_flag = formData.card_flag.trim() || null
        paymentMethodData.installment_limit = formData.installment_limit ? parseInt(formData.installment_limit) : null
        paymentMethodData.card_fee = formData.card_fee ? parseFloat(formData.card_fee) : null
      } else if (formData.type === 'boleto') {
        paymentMethodData.bank_code = formData.bank_code.trim() || null
        paymentMethodData.agency = formData.agency.trim() || null
        paymentMethodData.account_number = formData.account_number.trim() || null
        paymentMethodData.wallet_code = formData.wallet_code.trim() || null
        paymentMethodData.due_days = formData.due_days ? parseInt(formData.due_days) : null
      } else if (formData.type === 'transferencia') {
        paymentMethodData.bank_name = formData.bank_name.trim() || null
        paymentMethodData.account_type = formData.account_type
      } else if (formData.type === 'cheque') {
        paymentMethodData.bank_info = formData.bank_info.trim() || null
        paymentMethodData.check_limit = formData.check_limit ? parseFloat(formData.check_limit) : null
      }

      if (editingMethod) {
        await financeiroService.updatePaymentMethod(editingMethod.id, paymentMethodData)
        toast.success('Método de pagamento atualizado com sucesso!')
      } else {
        await financeiroService.createPaymentMethod(paymentMethodData as { name: string; description?: string; is_active?: boolean })
        toast.success('Método de pagamento criado com sucesso!')
      }
      
      onSuccess()
      onClose()
    } catch (error) {
      console.error('Erro ao salvar método de pagamento:', error)
      toast.error('Erro ao salvar método de pagamento')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4 lg:p-5">
      <div
        className="bg-white rounded-[16px] sm:rounded-[24px] lg:rounded-[32px] w-full max-w-[95vw] lg:max-w-[600px] max-h-[95vh] overflow-y-auto scrollbar-hide"
        style={{ fontFamily: "Poppins, sans-serif" }}
      >
        <div className="flex flex-col items-start p-4 sm:p-5 lg:p-6 gap-3 sm:gap-4">
          {/* Header */}
          <div className="flex justify-between items-center w-full h-9">
            <h2 className="font-medium text-lg sm:text-xl lg:text-2xl leading-9 text-black m-0">
              {editingMethod ? "Editar método de pagamento" : "Novo método de pagamento"}
            </h2>
            <button
              className="w-6 h-6 flex items-center justify-center text-[#5E5B5B] hover:text-gray-700"
              onClick={onClose}
              disabled={loading}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Informações do método (quando editando) */}
          {editingMethod && (
            <div className="w-full bg-[#F8F9FA] rounded-lg p-4">
              <h3 className="font-medium text-sm text-[#1B2228] mb-2">Informações do método</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-[#485B6B] font-medium">ID:</span>
                  <span className="ml-2 text-[#333333]">#{editingMethod.id}</span>
                </div>
                <div>
                  <span className="text-[#485B6B] font-medium">Tipo:</span>
                  <span className="ml-2 px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                    {editingMethod.type.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <div>
                  <span className="text-[#485B6B] font-medium">Status:</span>
                  <span className={`ml-2 px-2 py-1 rounded-full text-xs ${
                    editingMethod.is_active 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {editingMethod.is_active ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
                {editingMethod.type === 'pix' && editingMethod.pix_key && (
                  <div>
                    <span className="text-[#485B6B] font-medium">Chave PIX:</span>
                    <span className="ml-2 text-[#333333]">{editingMethod.pix_key}</span>
                  </div>
                )}
                {(editingMethod.type === 'cartao_credito' || editingMethod.type === 'cartao_debito') && editingMethod.card_flag && (
                  <div>
                    <span className="text-[#485B6B] font-medium">Bandeira:</span>
                    <span className="ml-2 text-[#333333]">{editingMethod.card_flag}</span>
                  </div>
                )}
                {editingMethod.processing_time && (
                  <div>
                    <span className="text-[#485B6B] font-medium">Processamento:</span>
                    <span className="ml-2 text-[#333333]">{editingMethod.processing_time}h</span>
                  </div>
                )}
                {editingMethod.tax_percentage && (
                  <div>
                    <span className="text-[#485B6B] font-medium">Taxa:</span>
                    <span className="ml-2 text-[#333333]">{editingMethod.tax_percentage}%</span>
                  </div>
                )}
                {editingMethod.minimum_value && (
                  <div>
                    <span className="text-[#485B6B] font-medium">Valor mín:</span>
                    <span className="ml-2 text-[#333333]">R$ {editingMethod.minimum_value.toFixed(2)}</span>
                  </div>
                )}
                {editingMethod.maximum_value && (
                  <div>
                    <span className="text-[#485B6B] font-medium">Valor máx:</span>
                    <span className="ml-2 text-[#333333]">R$ {editingMethod.maximum_value.toFixed(2)}</span>
                  </div>
                )}
                <div>
                  <span className="text-[#485B6B] font-medium">Criado em:</span>
                  <span className="ml-2 text-[#333333]">
                    {new Date(editingMethod.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                {editingMethod.updated_at && (
                  <div>
                    <span className="text-[#485B6B] font-medium">Atualizado em:</span>
                    <span className="ml-2 text-[#333333]">
                      {new Date(editingMethod.updated_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Form Fields */}
          <div className="w-full space-y-4">
            {/* Nome */}
            <div className="flex flex-col gap-1">
              <label className="font-medium text-sm text-[#485B6B]">Nome do método *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: PIX Empresa, Cartão Visa, Boleto Bancário..."
                className="p-3 bg-[#E8ECEF] border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#dde1e4]"
                disabled={loading}
              />
            </div>

            {/* Tipo de Método */}
            <div className="flex flex-col gap-1">
              <label className="font-medium text-sm text-[#485B6B]">Tipo de método *</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as typeof formData.type })}
                className="p-3 bg-[#E8ECEF] border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] focus:outline-none focus:bg-[#dde1e4]"
                disabled={loading}
              >
                <option value="pix">PIX</option>
                <option value="cartao_credito">Cartão de Crédito</option>
                <option value="cartao_debito">Cartão de Débito</option>
                <option value="boleto">Boleto Bancário</option>
                <option value="transferencia">Transferência Bancária</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>

            {/* Descrição */}
            <div className="flex flex-col gap-1">
              <label className="font-medium text-sm text-[#485B6B]">Descrição</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descrição opcional do método..."
                rows={2}
                className="p-3 bg-[#E8ECEF] border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] resize-none focus:outline-none focus:bg-[#dde1e4]"
                disabled={loading}
              />
            </div>

            {/* Campos específicos por tipo */}
            {formData.type === 'pix' && (
              <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-sm text-blue-800 mb-2">Configurações PIX</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Chave PIX</label>
                    <input
                      type="text"
                      value={formData.pix_key}
                      onChange={(e) => setFormData({ ...formData, pix_key: e.target.value })}
                      placeholder="Digite a chave PIX"
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Tipo de chave</label>
                    <select
                      value={formData.pix_key_type}
                      onChange={(e) => setFormData({ ...formData, pix_key_type: e.target.value as typeof formData.pix_key_type })}
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    >
                      <option value="cpf">CPF</option>
                      <option value="cnpj">CNPJ</option>
                      <option value="email">E-mail</option>
                      <option value="telefone">Telefone</option>
                      <option value="aleatoria">Chave Aleatória</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {(formData.type === 'cartao_credito' || formData.type === 'cartao_debito') && (
              <div className="space-y-4 p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-medium text-sm text-green-800 mb-2">
                  Configurações {formData.type === 'cartao_credito' ? 'Cartão de Crédito' : 'Cartão de Débito'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Bandeira</label>
                    <select
                      value={formData.card_flag}
                      onChange={(e) => setFormData({ ...formData, card_flag: e.target.value })}
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    >
                      <option value="">Selecione</option>
                      <option value="visa">Visa</option>
                      <option value="mastercard">Mastercard</option>
                      <option value="elo">Elo</option>
                      <option value="american">American Express</option>
                      <option value="hipercard">Hipercard</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Instituição</label>
                    <input
                      type="text"
                      value={formData.card_brand}
                      onChange={(e) => setFormData({ ...formData, card_brand: e.target.value })}
                      placeholder="Ex: Banco do Brasil, Itaú..."
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {formData.type === 'cartao_credito' && (
                    <div className="flex flex-col gap-1">
                      <label className="font-medium text-sm text-[#485B6B]">Limite de parcelas</label>
                      <input
                        type="number"
                        min="1"
                        max="24"
                        value={formData.installment_limit}
                        onChange={(e) => setFormData({ ...formData, installment_limit: e.target.value })}
                        placeholder="12"
                        className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                        disabled={loading}
                      />
                    </div>
                  )}
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Taxa do cartão (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.card_fee}
                      onChange={(e) => setFormData({ ...formData, card_fee: e.target.value })}
                      placeholder="3.99"
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                </div>
              </div>
            )}

            {formData.type === 'boleto' && (
              <div className="space-y-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <h4 className="font-medium text-sm text-yellow-800 mb-2">Configurações Boleto</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Código do banco</label>
                    <input
                      type="text"
                      value={formData.bank_code}
                      onChange={(e) => setFormData({ ...formData, bank_code: e.target.value })}
                      placeholder="Ex: 001, 341, 237..."
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Agência</label>
                    <input
                      type="text"
                      value={formData.agency}
                      onChange={(e) => setFormData({ ...formData, agency: e.target.value })}
                      placeholder="Ex: 1234-5"
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Conta</label>
                    <input
                      type="text"
                      value={formData.account_number}
                      onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                      placeholder="Ex: 12345-6"
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Carteira</label>
                    <input
                      type="text"
                      value={formData.wallet_code}
                      onChange={(e) => setFormData({ ...formData, wallet_code: e.target.value })}
                      placeholder="Ex: 18, 102..."
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-medium text-sm text-[#485B6B]">Dias para vencimento</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={formData.due_days}
                    onChange={(e) => setFormData({ ...formData, due_days: e.target.value })}
                    placeholder="30"
                    className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa] w-full sm:w-48"
                    disabled={loading}
                  />
                </div>
              </div>
            )}

            {formData.type === 'transferencia' && (
              <div className="space-y-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
                <h4 className="font-medium text-sm text-purple-800 mb-2">Configurações Transferência</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Nome do banco</label>
                    <input
                      type="text"
                      value={formData.bank_name}
                      onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                      placeholder="Ex: Banco do Brasil"
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Tipo de conta</label>
                    <select
                      value={formData.account_type}
                      onChange={(e) => setFormData({ ...formData, account_type: e.target.value as typeof formData.account_type })}
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    >
                      <option value="corrente">Conta Corrente</option>
                      <option value="poupanca">Poupança</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {formData.type === 'cheque' && (
              <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <h4 className="font-medium text-sm text-gray-800 mb-2">Configurações Cheque</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Informações bancárias</label>
                    <input
                      type="text"
                      value={formData.bank_info}
                      onChange={(e) => setFormData({ ...formData, bank_info: e.target.value })}
                      placeholder="Ex: Banco do Brasil - Ag: 1234"
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-medium text-sm text-[#485B6B]">Limite cheque (R$)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.check_limit}
                      onChange={(e) => setFormData({ ...formData, check_limit: e.target.value })}
                      placeholder="5000.00"
                      className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                      disabled={loading}
                    />
                  </div>
                </div>
              </div>
            )}

            {formData.type === 'dinheiro' && (
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-medium text-sm text-green-800 mb-2">Pagamento em Dinheiro</h4>
                <p className="text-sm text-gray-600">Este método não requer configurações adicionais específicas.</p>
              </div>
            )}

            {/* Configurações gerais */}
            <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h4 className="font-medium text-sm text-gray-800 mb-2">Configurações Gerais</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-medium text-sm text-[#485B6B]">Tempo de processamento (horas)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.processing_time}
                    onChange={(e) => setFormData({ ...formData, processing_time: e.target.value })}
                    placeholder="24"
                    className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                    disabled={loading}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-medium text-sm text-[#485B6B]">Taxa percentual (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.tax_percentage}
                    onChange={(e) => setFormData({ ...formData, tax_percentage: e.target.value })}
                    placeholder="2.99"
                    className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-medium text-sm text-[#485B6B]">Taxa fixa (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.fixed_fee}
                    onChange={(e) => setFormData({ ...formData, fixed_fee: e.target.value })}
                    placeholder="5.00"
                    className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                    disabled={loading}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-medium text-sm text-[#485B6B]">Valor mínimo (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.minimum_value}
                    onChange={(e) => setFormData({ ...formData, minimum_value: e.target.value })}
                    placeholder="10.00"
                    className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-medium text-sm text-[#485B6B]">Valor máximo (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.maximum_value}
                    onChange={(e) => setFormData({ ...formData, maximum_value: e.target.value })}
                    placeholder="50000.00"
                    className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                    disabled={loading}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-medium text-sm text-[#485B6B]">Limite diário (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.daily_limit}
                    onChange={(e) => setFormData({ ...formData, daily_limit: e.target.value })}
                    placeholder="10000.00"
                    className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa]"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-medium text-sm text-[#485B6B]">Limite mensal (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.monthly_limit}
                  onChange={(e) => setFormData({ ...formData, monthly_limit: e.target.value })}
                  placeholder="100000.00"
                  className="p-3 bg-white border-[1.5px] border-[#5E5B5B] rounded-xl font-normal text-base text-[#333333] placeholder-[#5E5B5B] focus:outline-none focus:bg-[#f8f9fa] w-full sm:w-60"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Status Ativo */}
            <div className="flex items-center justify-between">
              <label className="font-medium text-sm text-[#485B6B]">Método ativo?</label>
              <label className="flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="sr-only"
                  disabled={loading}
                />
                <span
                  className={`relative inline-block w-10 h-6 transition-colors duration-200 ease-in-out rounded-full ${
                    formData.is_active ? "bg-[#FD0544]" : "bg-[#A8A8A8]"
                  }`}
                >
                  <span
                    className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-200 ${
                      formData.is_active ? "translate-x-4" : ""
                    }`}
                  />
                </span>
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-3 sm:gap-4 w-full pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex justify-center items-center p-3 gap-2 w-full sm:w-[107px] h-12 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              <span className="font-semibold text-base leading-6 text-[#5E5B5B]">Cancelar</span>
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="flex justify-center items-center p-3 gap-2 w-full sm:w-[226px] h-12 bg-[#FD0544] rounded-xl hover:bg-[#e8004c] transition-colors disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save className="w-5 h-5 text-[#FEFEFE]" />
              )}
              <span className="font-semibold text-base leading-6 text-[#FEFEFE]">
                {loading ? (editingMethod ? "Atualizando..." : "Criando...") : (editingMethod ? "Salvar alterações" : "Criar método")}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function MetodosPagamento() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null)

  const fetchPaymentMethods = async () => {
    try {
      const data = await financeiroService.getPaymentMethods()
      setPaymentMethods(data)
    } catch (error) {
      console.error('Erro ao carregar métodos de pagamento:', error)
      toast.error('Erro ao carregar métodos de pagamento')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPaymentMethods()
  }, [])

  const handleOpenModal = (method?: PaymentMethod) => {
    setEditingMethod(method || null)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingMethod(null)
  }

  const handleSuccess = () => {
    fetchPaymentMethods()
  }

  const handleDelete = async (id: number) => {
    if (confirm('Tem certeza que deseja excluir este método de pagamento?')) {
      try {
        await financeiroService.deletePaymentMethod(id)
        toast.success('Método de pagamento excluído com sucesso!')
        fetchPaymentMethods()
      } catch (error) {
        console.error('Erro ao excluir método de pagamento:', error)
        toast.error('Erro ao excluir método de pagamento')
      }
    }
  }

  return (
    <>
      <PaymentMethodModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        editingMethod={editingMethod}
      />
      
      <div className="p-4 bg-white rounded-lg shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-blue-600" />
            <h2 className="text-xl font-semibold">Métodos de Pagamento</h2>
          </div>
          
          <button 
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 bg-[#FD0544] text-white px-4 py-2 rounded-lg hover:bg-[#e8004c] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Novo Método
          </button>
        </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="text-gray-500">Carregando métodos de pagamento...</div>
        </div>
      ) : paymentMethods.length === 0 ? (
        <div className="text-center py-8">
          <CreditCard className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <div className="text-gray-500 mb-2">Nenhum método de pagamento cadastrado</div>
          <div className="text-sm text-gray-400">Clique em &quot;Novo Método&quot; para adicionar o primeiro</div>
        </div>
      ) : (
        <div className="space-y-2">
          {paymentMethods.map((method) => {
            const getTypeLabel = (type: string) => {
              const types: Record<string, string> = {
                'pix': 'PIX',
                'cartao_credito': 'Cartão de Crédito',
                'cartao_debito': 'Cartão de Débito', 
                'boleto': 'Boleto Bancário',
                'transferencia': 'Transferência',
                'dinheiro': 'Dinheiro',
                'cheque': 'Cheque'
              }
              return types[type] || type
            }

            const getTypeColor = (type: string) => {
              const colors: Record<string, string> = {
                'pix': 'bg-blue-100 text-blue-800',
                'cartao_credito': 'bg-green-100 text-green-800',
                'cartao_debito': 'bg-emerald-100 text-emerald-800',
                'boleto': 'bg-yellow-100 text-yellow-800',
                'transferencia': 'bg-purple-100 text-purple-800',
                'dinheiro': 'bg-green-100 text-green-800',
                'cheque': 'bg-gray-100 text-gray-800'
              }
              return colors[type] || 'bg-gray-100 text-gray-800'
            }

            return (
              <div key={method.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-medium">{method.name}</h3>
                    <span className={`px-2 py-1 text-xs rounded-full ${getTypeColor(method.type)}`}>
                      {getTypeLabel(method.type)}
                    </span>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      method.is_active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {method.is_active ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  
                  {method.description && (
                    <p className="text-sm text-gray-600 mb-2">{method.description}</p>
                  )}
                  
                  {/* Informações específicas por tipo */}
                  <div className="flex flex-wrap gap-4 mb-2 text-xs text-gray-500">
                    {method.type === 'pix' && method.pix_key && (
                      <span>Chave: {method.pix_key}</span>
                    )}
                    {(method.type === 'cartao_credito' || method.type === 'cartao_debito') && (
                      <>
                        {method.card_flag && <span>Bandeira: {method.card_flag}</span>}
                        {method.card_brand && <span>Instituição: {method.card_brand}</span>}
                        {method.installment_limit && method.type === 'cartao_credito' && (
                          <span>Parcelas: até {method.installment_limit}x</span>
                        )}
                        {method.card_fee && <span>Taxa: {method.card_fee}%</span>}
                      </>
                    )}
                    {method.type === 'boleto' && (
                      <>
                        {method.bank_code && <span>Banco: {method.bank_code}</span>}
                        {method.due_days && <span>Vencimento: {method.due_days} dias</span>}
                      </>
                    )}
                    {method.type === 'transferencia' && (
                      <>
                        {method.bank_name && <span>Banco: {method.bank_name}</span>}
                        {method.account_type && <span>Tipo: {method.account_type}</span>}
                      </>
                    )}
                    {method.type === 'cheque' && (
                      <>
                        {method.bank_info && <span>Banco: {method.bank_info}</span>}
                        {method.check_limit && <span>Limite: R$ {method.check_limit.toFixed(2)}</span>}
                      </>
                    )}
                  </div>

                  {/* Informações gerais */}
                  <div className="flex flex-wrap gap-4 mb-1 text-xs text-gray-500">
                    {method.processing_time && (
                      <span>Processamento: {method.processing_time}h</span>
                    )}
                    {method.tax_percentage && (
                      <span>Taxa: {method.tax_percentage}%</span>
                    )}
                    {method.fixed_fee && (
                      <span>Taxa fixa: R$ {method.fixed_fee.toFixed(2)}</span>
                    )}
                    {method.minimum_value && (
                      <span>Mín: R$ {method.minimum_value.toFixed(2)}</span>
                    )}
                    {method.maximum_value && (
                      <span>Máx: R$ {method.maximum_value.toFixed(2)}</span>
                    )}
                    {method.daily_limit && (
                      <span>Limite diário: R$ {method.daily_limit.toFixed(2)}</span>
                    )}
                  </div>
                  
                  <p className="text-xs text-gray-400">
                    Criado em {new Date(method.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenModal(method)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <Edit className="h-4 w-4 text-gray-600" />
                  </button>
                  <button
                    onClick={() => handleDelete(method.id)}
                    className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      </div>
    </>
  )
}