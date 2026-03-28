"use client"
import { useState } from "react"
import { X, Settings, Tag, Building2 } from "lucide-react"
import GerenciarCategorias from './gerenciar-categorias'
import GerenciarCentrosCusto from './gerenciar-centros-custo'

interface ModalConfiguracoesProps {
  isOpen: boolean
  onClose: () => void
  initialTab?: 'categories' | 'cost-centers'
}

export default function ModalConfiguracoes({ isOpen, onClose, initialTab = 'categories' }: ModalConfiguracoesProps) {
  const [activeTab, setActiveTab] = useState<'categories' | 'cost-centers'>(initialTab)

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <Settings className="w-6 h-6 text-[#FD0544]" />
            <h2 className="text-2xl font-bold text-gray-900">Configurações Financeiras</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 mx-6 mt-4">
          <button
            className={`flex-1 rounded-md py-2 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'categories'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
            onClick={() => setActiveTab('categories')}
          >
            <Tag className="w-4 h-4" />
            Categorias
          </button>
          <button
            className={`flex-1 rounded-md py-2 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'cost-centers'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
            onClick={() => setActiveTab('cost-centers')}
          >
            <Building2 className="w-4 h-4" />
            Centros de Custo
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'categories' && (
            <div className="px-6 pb-6">
              <GerenciarCategorias />
            </div>
          )}
          {activeTab === 'cost-centers' && (
            <div className="px-6 pb-6">
              <GerenciarCentrosCusto />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}