'use client'

import React from 'react'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Building2, Tag, CreditCard, Calendar, User, Edit, Hash, Landmark } from 'lucide-react'
import { motion, HTMLMotionProps } from 'framer-motion'
import { CostCenter, Category, PaymentMethod } from './parameters-table'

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

interface ParametrosDetalhesProps extends HTMLMotionProps<"div"> {
  activeTab: 'centros-custo' | 'categorias' | 'metodos-pagamento' | 'contas-bancarias'
  selectedItem: ParameterItem | null
  onEdit: () => void
  onClose: () => void
}

const InfoField = ({ icon, label, children, className }: { icon: React.ReactNode, label: string, children: React.ReactNode, className?: string }) => (
  <motion.div variants={itemVariants} className={className}>
    <div className="flex items-center gap-2 text-sm text-gray-500">
      {icon}
      <span>{label}</span>
    </div>
    <div className="mt-1 text-base font-medium text-gray-900">
      {children}
    </div>
  </motion.div>
);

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

export default function ParametrosDetalhes({
  activeTab,
  selectedItem,
  onEdit,
  onClose,
  ...props
}: ParametrosDetalhesProps) {

  if (!selectedItem) {
    return (
      <div className="space-y-6 p-3 h-full flex items-center justify-center">
        <div className="text-center text-gray-500">
          <div className="mb-4">
            {activeTab === 'centros-custo' && <Building2 className="w-12 h-12 mx-auto text-gray-300" />}
            {activeTab === 'categorias' && <Tag className="w-12 h-12 mx-auto text-gray-300" />}
            {activeTab === 'metodos-pagamento' && <CreditCard className="w-12 h-12 mx-auto text-gray-300" />}
            {activeTab === 'contas-bancarias' && <Landmark className="w-12 h-12 mx-auto text-gray-300" />}
          </div>
          <p className="text-lg font-medium mb-2">Nenhum item selecionado</p>
          <p className="text-sm">
            {activeTab === 'centros-custo' && 'Selecione um centro de custo para ver os detalhes'}
            {activeTab === 'categorias' && 'Selecione uma categoria para ver os detalhes'}
            {activeTab === 'metodos-pagamento' && 'Selecione um método de pagamento para ver os detalhes'}
            {activeTab === 'contas-bancarias' && 'Selecione uma conta bancária para ver os detalhes'}
          </p>
        </div>
      </div>
    )
  }

  const getIcon = () => {
    switch (activeTab) {
      case 'centros-custo':
        return <Building2 className="h-5 w-5" />
      case 'categorias':
        return <Tag className="h-5 w-5" />
      case 'metodos-pagamento':
        return <CreditCard className="h-5 w-5" />
      case 'contas-bancarias':
        return <Landmark className="h-5 w-5" />
      default:
        return null
    }
  }

  const getActionButtonText = () => {
    switch (activeTab) {
      case 'centros-custo':
        return 'Editar Centro de Custo'
      case 'categorias':
        return 'Editar Categoria'
      case 'metodos-pagamento':
        return 'Editar Método de Pagamento'
      case 'contas-bancarias':
        return 'Editar Conta Bancária'
      default:
        return 'Editar'
    }
  }

  return (
    <motion.div
      className="space-y-6 p-3"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      {...props}
    >
      {/* Mobile edit button */}
      <motion.div variants={itemVariants} className="sm:hidden">
        <Button
          onClick={onEdit}
          className="w-full flex items-center justify-center gap-2 bg-[#FD0544] hover:bg-[#e8004c] text-white"
        >
          <Edit className="w-4 h-4" />
          {getActionButtonText()}
        </Button>
      </motion.div>

      <InfoField icon={getIcon()} label={activeTab === 'contas-bancarias' ? 'Nome da Conta' : 'Nome'}>
        {'name' in selectedItem ? selectedItem.name : 'bank_name' in selectedItem ? selectedItem.bank_name : ''}
      </InfoField>

      {/* Bank account specific fields */}
      {activeTab === 'contas-bancarias' && 'bank_name' in selectedItem && (
        <>
          <InfoField icon={<Landmark className="h-5 w-5" />} label="Nome do Banco">
            <div className="flex items-center gap-3">
              {selectedItem.bank_image && (
                <img 
                  src={selectedItem.bank_image} 
                  alt={selectedItem.bank_name}
                  className="w-8 h-8 rounded object-contain bg-white border border-gray-200"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              )}
              <span>{selectedItem.bank_name}</span>
            </div>
          </InfoField>

          <InfoField icon={<Hash className="h-5 w-5" />} label="Número da Conta">
            <span className="font-mono">{selectedItem.account_number}</span>
          </InfoField>

          <InfoField icon={<Hash className="h-5 w-5" />} label="Agência">
            <span className="font-mono">{selectedItem.agency}</span>
          </InfoField>

          <InfoField icon={<Tag className="h-5 w-5" />} label="Tipo de Conta">
            {selectedItem.account_type}
          </InfoField>
        </>
      )}

      {activeTab === 'centros-custo' && 'code' in selectedItem && (
        <InfoField icon={<Hash className="h-5 w-5" />} label="Código">
          <span className="font-mono">{selectedItem.code}</span>
        </InfoField>
      )}

      <InfoField icon={<Tag className="h-5 w-5" />} label="Status">
        <Badge
          className={`text-xs px-2 py-1 rounded-full ${
            selectedItem.is_active
              ? "bg-green-200 text-green-800"
              : "bg-red-200 text-red-800"
          }`}
        >
          {selectedItem.is_active ? 'Ativo' : 'Inativo'}
        </Badge>
      </InfoField>

      <InfoField icon={<Calendar className="h-5 w-5" />} label="Data de Criação">
        {new Date(selectedItem.created_at).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}
      </InfoField>

      <InfoField icon={<User className="h-5 w-5" />} label="ID do Sistema">
        <span className="font-mono">#{selectedItem.id}</span>
      </InfoField>

      {selectedItem.description && (
        <InfoField icon={<Tag className="h-5 w-5" />} label="Descrição">
          <div className="bg-gray-100 border border-gray-300 rounded-xl p-3">
            <p className="text-sm">{selectedItem.description}</p>
          </div>
        </InfoField>
      )}

      {/* Desktop edit button */}
      <motion.div variants={itemVariants} className="hidden sm:block">
        <Button
          onClick={onEdit}
          variant="outline"
          className="w-full flex items-center justify-center gap-2 border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544]/10"
        >
          <Edit className="w-4 h-4" />
          {getActionButtonText()}
        </Button>
      </motion.div>
    </motion.div>
  );
}