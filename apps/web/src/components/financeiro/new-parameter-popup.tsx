'use client'

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Textarea } from '../ui/textarea'
import { Switch } from '../ui/switch'
import { Building2, Tag, CreditCard, Landmark } from 'lucide-react'
import { toast } from 'sonner'
import { parametersService, CostCenter, Category, PaymentMethod } from '@/lib/parametros'

export interface BankAccount {
  id: number
  bank_name: string
  bank_image?: string
  account_number: string
  agency: string
  account_type: string
  description?: string
  is_active: boolean
  created_at: string
}

type ParameterItem = CostCenter | Category | PaymentMethod | BankAccount

interface NewParameterPopupProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  activeTab: 'centros-custo' | 'categorias' | 'metodos-pagamento' | 'contas-bancarias'
  editingItem?: ParameterItem | null
}

export default function NewParameterPopup({
  open,
  onClose,
  onSuccess,
  activeTab,
  editingItem = null,
}: NewParameterPopupProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    is_active: true,
    // Bank account specific fields
    bank_name: '',
    bank_image: '',
    account_number: '',
    agency: '',
    account_type: '',
  })

  // Load form data when editing
  useEffect(() => {
    if (editingItem) {
      setFormData({
        code: 'code' in editingItem ? editingItem.code : '',
        name: 'name' in editingItem ? editingItem.name : '',
        description: editingItem.description || '',
        is_active: editingItem.is_active,
        // Bank account specific fields
        bank_name: 'bank_name' in editingItem ? editingItem.bank_name : '',
        bank_image: 'bank_image' in editingItem ? editingItem.bank_image || '' : '',
        account_number: 'account_number' in editingItem ? editingItem.account_number : '',
        agency: 'agency' in editingItem ? editingItem.agency : '',
        account_type: 'account_type' in editingItem ? editingItem.account_type : '',
      })
    } else {
      setFormData({
        code: '',
        name: '',
        description: '',
        is_active: true,
        // Bank account specific fields
        bank_name: '',
        bank_image: '',
        account_number: '',
        agency: '',
        account_type: '',
      })
    }
  }, [editingItem, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      let data: any = {}
      
      // Prepare data based on active tab
      switch (activeTab) {
        case 'centros-custo':
          data = {
            code: formData.code,
            name: formData.name,
            description: formData.description,
            is_active: formData.is_active
          }
          break
        case 'categorias':
        case 'metodos-pagamento':
          data = {
            name: formData.name,
            description: formData.description,
            is_active: formData.is_active
          }
          break
        case 'contas-bancarias':
          data = {
            bank_name: formData.bank_name,
            bank_image: formData.bank_image,
            account_number: formData.account_number,
            agency: formData.agency,
            account_type: formData.account_type,
            description: formData.description,
            is_active: formData.is_active
          }
          break
      }

      switch (activeTab) {
        case 'centros-custo':
          if (editingItem) {
            await parametersService.costCenters.updateCostCenter(editingItem.id, data)
            toast.success('Centro de custo atualizado com sucesso!')
          } else {
            await parametersService.costCenters.createCostCenter(data)
            toast.success('Centro de custo criado com sucesso!')
          }
          break

        case 'categorias':
          if (editingItem) {
            await parametersService.categories.updateCategory(editingItem.id, data)
            toast.success('Categoria atualizada com sucesso!')
          } else {
            await parametersService.categories.createCategory(data)
            toast.success('Categoria criada com sucesso!')
          }
          break

        case 'metodos-pagamento':
          if (editingItem) {
            await parametersService.paymentMethods.updatePaymentMethod(editingItem.id, data)
            toast.success('Método de pagamento atualizado com sucesso!')
          } else {
            await parametersService.paymentMethods.createPaymentMethod(data)
            toast.success('Método de pagamento criado com sucesso!')
          }
          break

        case 'contas-bancarias':
          if (editingItem) {
            await parametersService.bankAccounts.updateBankAccount(editingItem.id, data as BankAccountUpdateData)
            toast.success("Conta bancária atualizada com sucesso!")
          } else {
            await parametersService.bankAccounts.createBankAccount(data as BankAccountCreateData)
            toast.success('Conta bancária criada com sucesso!')
          }
          break
      }

      onSuccess()
      onClose()
    } catch (error) {
      console.error('Erro ao salvar:', error)
      toast.error('Erro ao salvar. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const getTitle = () => {
    const action = editingItem ? 'Editar' : 'Nova'
    switch (activeTab) {
      case 'centros-custo':
        return `${action} Centro de Custo`
      case 'categorias':
        return `${action} Categoria`
      case 'metodos-pagamento':
        return `${action} Método de Pagamento`
      case 'contas-bancarias':
        return `${action} Conta Bancária`
      default:
        return action
    }
  }

  const getIcon = () => {
    switch (activeTab) {
      case 'centros-custo':
        return <Building2 className="w-6 h-6" />
      case 'categorias':
        return <Tag className="w-6 h-6" />
      case 'metodos-pagamento':
        return <CreditCard className="w-6 h-6" />
      case 'contas-bancarias':
        return <Landmark className="w-6 h-6" />
      default:
        return null
    }
  }

  if (!open) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-[32px] p-4 md:p-8 w-full max-w-[600px] max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-medium text-lg md:text-2xl leading-9 text-black">
            {getTitle()}
          </h2>
          <button
            className="text-[#5E5B5B] text-xl md:text-2xl font-bold cursor-pointer"
            type="button"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* Code field (only for cost centers) */}
          {activeTab === 'centros-custo' && (
            <div className="flex flex-col gap-1">
              <Label htmlFor="code" className="text-sm font-medium text-[#485B6B]">
                Código *
              </Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="Ex: OP001, ADM001"
                className="h-14 bg-[#E8ECEF] border-0 rounded-lg placeholder:text-[#5E5B5B] text-base p-4"
                required
              />
            </div>
          )}

          {/* Name field */}
          <div className="flex flex-col gap-1">
            <Label htmlFor="name" className="text-sm font-medium text-[#485B6B]">
              {activeTab === 'contas-bancarias' ? 'Nome da Conta *' : 'Nome *'}
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder={
                activeTab === 'centros-custo' ? 'Ex: Operacional, Comercial' :
                activeTab === 'categorias' ? 'Ex: Serviços, Produtos' :
                activeTab === 'metodos-pagamento' ? 'Ex: PIX, Boleto' :
                'Ex: Conta Corrente Principal'
              }
              className="h-14 bg-[#E8ECEF] border-0 rounded-lg placeholder:text-[#5E5B5B] text-base p-4"
              required
            />
          </div>

          {/* Bank account specific fields */}
          {activeTab === 'contas-bancarias' && (
            <>
              {/* Bank name field */}
              <div className="flex flex-col gap-1">
                <Label htmlFor="bank_name" className="text-sm font-medium text-[#485B6B]">
                  Nome do Banco *
                </Label>
                <Input
                  id="bank_name"
                  value={formData.bank_name}
                  onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                  placeholder="Ex: Banco do Brasil, Itaú, Bradesco"
                  className="h-14 bg-[#E8ECEF] border-0 rounded-lg placeholder:text-[#5E5B5B] text-base p-4"
                  required
                />
              </div>

              {/* Bank image field */}
              <div className="flex flex-col gap-1">
                <Label htmlFor="bank_image" className="text-sm font-medium text-[#485B6B]">
                  URL da Imagem do Banco
                </Label>
                <Input
                  id="bank_image"
                  value={formData.bank_image}
                  onChange={(e) => setFormData({ ...formData, bank_image: e.target.value })}
                  placeholder="Ex: https://exemplo.com/logo-banco.png"
                  className="h-14 bg-[#E8ECEF] border-0 rounded-lg placeholder:text-[#5E5B5B] text-base p-4"
                />
              </div>

              {/* Account number and agency in a row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="account_number" className="text-sm font-medium text-[#485B6B]">
                    Número da Conta *
                  </Label>
                  <Input
                    id="account_number"
                    value={formData.account_number}
                    onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                    placeholder="Ex: 12345-6"
                    className="h-14 bg-[#E8ECEF] border-0 rounded-lg placeholder:text-[#5E5B5B] text-base p-4"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="agency" className="text-sm font-medium text-[#485B6B]">
                    Agência *
                  </Label>
                  <Input
                    id="agency"
                    value={formData.agency}
                    onChange={(e) => setFormData({ ...formData, agency: e.target.value })}
                    placeholder="Ex: 1234"
                    className="h-14 bg-[#E8ECEF] border-0 rounded-lg placeholder:text-[#5E5B5B] text-base p-4"
                    required
                  />
                </div>
              </div>

              {/* Account type field */}
              <div className="flex flex-col gap-1">
                <Label htmlFor="account_type" className="text-sm font-medium text-[#485B6B]">
                  Tipo de Conta *
                </Label>
                <Input
                  id="account_type"
                  value={formData.account_type}
                  onChange={(e) => setFormData({ ...formData, account_type: e.target.value })}
                  placeholder="Ex: Conta Corrente, Conta Poupança"
                  className="h-14 bg-[#E8ECEF] border-0 rounded-lg placeholder:text-[#5E5B5B] text-base p-4"
                  required
                />
              </div>
            </>
          )}

          {/* Description field */}
          <div className="flex flex-col gap-1">
            <Label htmlFor="description" className="text-sm font-medium text-[#485B6B]">
              Descrição
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Adicione uma descrição detalhada..."
              className="h-24 bg-[#E8ECEF] border-0 rounded-lg placeholder:text-[#5E5B5B] text-base p-4 resize-none"
              rows={3}
            />
          </div>

          {/* Active status */}
          <div className="flex items-center justify-between p-4 bg-[#E8ECEF] rounded-lg">
            <div className="space-y-1">
              <Label className="text-sm font-medium text-[#485B6B]">
                Status Ativo
              </Label>
              <p className="text-xs text-[#5E5B5B]">
                {formData.is_active 
                  ? 'Este item estará disponível para uso' 
                  : 'Este item ficará oculto e indisponível'}
              </p>
            </div>
            <Switch
              checked={formData.is_active}
              onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              className="data-[state=checked]:bg-[#FD0544]"
            />
          </div>

          {/* Actions */}
          <div className="flex flex-col md:flex-row items-center gap-4 pt-6">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="w-full md:w-[107px] rounded-xl h-12 text-base font-semibold text-[#5E5B5B] cursor-pointer"
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="w-full md:w-[226px] bg-[#FD0544] text-white hover:bg-[#FD0544]/90 rounded-xl h-12 text-base font-semibold cursor-pointer"
            >
              {loading ? 'Salvando...' : editingItem ? 'Atualizar' : 'Salvar'}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}