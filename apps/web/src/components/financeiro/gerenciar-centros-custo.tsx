"use client"
import { useState, useEffect } from "react"
import { Plus, Edit2, Trash2, Save, X } from "lucide-react"
import { toast } from "sonner"
import { financeiroService } from "@/lib/api"

interface CostCenter {
  id: number
  code: string
  name: string
  description?: string
  is_active: boolean
  budget?: number
  manager?: string
  created_at: string
}

interface CostCenterFormData {
  code: string
  name: string
  description: string
  budget: string
  manager: string
}

export default function GerenciarCentrosCusto() {
  const [costCenters, setCostCenters] = useState<CostCenter[]>([])
  const [loading, setLoading] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingCostCenter, setEditingCostCenter] = useState<CostCenter | null>(null)
  const [formData, setFormData] = useState<CostCenterFormData>({
    code: "",
    name: "",
    description: "",
    budget: "",
    manager: ""
  })

  useEffect(() => {
    loadCostCenters()
  }, [])

  const loadCostCenters = async () => {
    setLoading(true)
    try {
      const data = await financeiroService.getCostCenters()
      setCostCenters(data)
    } catch (error) {
      console.error('Erro ao carregar centros de custo:', error)
      toast.error('Erro ao carregar centros de custo')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.code.trim() || !formData.name.trim()) {
      toast.error('Código e nome são obrigatórios')
      return
    }

    setLoading(true)
    try {
      const submitData = {
        ...formData,
        budget: formData.budget ? parseFloat(formData.budget.replace(/[R$\s,]/g, '').replace('.', '')) / 100 : undefined
      }

      if (editingCostCenter) {
        await financeiroService.updateCostCenter(editingCostCenter.id, submitData)
        toast.success('Centro de custo atualizado com sucesso!')
      } else {
        await financeiroService.createCostCenter(submitData)
        toast.success('Centro de custo criado com sucesso!')
      }
      
      resetForm()
      await loadCostCenters()
    } catch (error: unknown) {
      console.error('Erro ao salvar centro de custo:', error)
      let errorMessage = 'Erro ao salvar centro de custo'
      
      try {
        if (error && typeof error === 'object' && 'response' in error && 
            error.response && typeof error.response === 'object' && 'data' in error.response &&
            error.response.data && typeof error.response.data === 'object' && 'detail' in error.response.data) {
          const detail = (error.response.data as { detail: string }).detail
          errorMessage = typeof detail === 'string' ? detail : String(detail)
        }
      } catch (parseError) {
        console.error('Erro ao processar mensagem de erro:', parseError)
      }
      
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (costCenter: CostCenter) => {
    setEditingCostCenter(costCenter)
    setFormData({
      code: costCenter.code,
      name: costCenter.name,
      description: costCenter.description || "",
      budget: costCenter.budget ? formatCurrency(costCenter.budget.toString()) : "",
      manager: costCenter.manager || ""
    })
    setIsFormOpen(true)
  }

  const handleDelete = async (costCenter: CostCenter) => {
    if (!confirm(`Tem certeza que deseja excluir o centro de custo "${costCenter.code} - ${costCenter.name}"?`)) {
      return
    }

    setLoading(true)
    try {
      await financeiroService.deleteCostCenter(costCenter.id)
      toast.success('Centro de custo excluído com sucesso!')
      await loadCostCenters()
    } catch (error) {
      console.error('Erro ao excluir centro de custo:', error)
      toast.error('Erro ao excluir centro de custo')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleActive = async (costCenter: CostCenter) => {
    setLoading(true)
    try {
      await financeiroService.updateCostCenter(costCenter.id, {
        is_active: !costCenter.is_active
      })
      toast.success(`Centro de custo ${!costCenter.is_active ? 'ativado' : 'desativado'} com sucesso!`)
      await loadCostCenters()
    } catch (error) {
      console.error('Erro ao alterar status do centro de custo:', error)
      toast.error('Erro ao alterar status do centro de custo')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({ code: "", name: "", description: "", budget: "", manager: "" })
    setEditingCostCenter(null)
    setIsFormOpen(false)
  }

  const formatCurrency = (value: string) => {
    const numbers = value.replace(/\D/g, "")
    const amount = Number.parseFloat(numbers) / 100
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(amount)
  }

  const handleBudgetChange = (value: string) => {
    const formatted = formatCurrency(value)
    setFormData(prev => ({ ...prev, budget: formatted }))
  }

  return (
    <div className="py-4">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Gerenciar Centros de Custo</h3>
        <button
          onClick={() => setIsFormOpen(true)}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-[#FD0544] text-white rounded-lg hover:bg-[#e8004c] transition-colors disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          Novo Centro de Custo
        </button>
      </div>

      {/* Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                {editingCostCenter ? 'Editar Centro de Custo' : 'Novo Centro de Custo'}
              </h3>
              <button
                onClick={resetForm}
                disabled={loading}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Código *
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    disabled={loading}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FD0544] disabled:opacity-50"
                    placeholder="Ex: ADM001"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    disabled={loading}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FD0544] disabled:opacity-50"
                    placeholder="Nome do centro"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  disabled={loading}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FD0544] disabled:opacity-50 resize-none"
                  placeholder="Descrição do centro de custo"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Orçamento
                  </label>
                  <input
                    type="text"
                    value={formData.budget}
                    onChange={(e) => handleBudgetChange(e.target.value)}
                    disabled={loading}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FD0544] disabled:opacity-50"
                    placeholder="R$ 0,00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Responsável
                  </label>
                  <input
                    type="text"
                    value={formData.manager}
                    onChange={(e) => setFormData(prev => ({ ...prev, manager: e.target.value }))}
                    disabled={loading}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FD0544] disabled:opacity-50"
                    placeholder="Nome do responsável"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={loading}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[#FD0544] text-white rounded-lg hover:bg-[#e8004c] transition-colors disabled:opacity-50"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {editingCostCenter ? 'Atualizar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cost Centers List */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Código
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nome
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Responsável
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Orçamento
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    Carregando centros de custo...
                  </td>
                </tr>
              ) : costCenters.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    Nenhum centro de custo encontrado
                  </td>
                </tr>
              ) : (
                costCenters.map((costCenter) => (
                  <tr key={costCenter.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {costCenter.code}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 font-medium">
                        {costCenter.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {costCenter.description || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {costCenter.manager || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {costCenter.budget 
                          ? new Intl.NumberFormat("pt-BR", {
                              style: "currency",
                              currency: "BRL",
                            }).format(costCenter.budget)
                          : '-'
                        }
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleActive(costCenter)}
                        disabled={loading}
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full transition-colors disabled:opacity-50 ${
                          costCenter.is_active
                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                        }`}
                      >
                        {costCenter.is_active ? 'Ativo' : 'Inativo'}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(costCenter)}
                          disabled={loading}
                          className="text-blue-600 hover:text-blue-900 disabled:opacity-50"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(costCenter)}
                          disabled={loading}
                          className="text-red-600 hover:text-red-900 disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}