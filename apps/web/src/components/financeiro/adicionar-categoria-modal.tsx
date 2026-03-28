"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { X, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import api from "@/lib/api"

interface AdicionarCategoriaModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

interface CategoryForm {
  name: string
  description: string
  is_active: boolean
}

interface CostCenter {
  id: string
  name: string
  description: string
}

const predefinedColors = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
]

export default function AdicionarCategoriaModal({ isOpen, onClose, onSuccess }: AdicionarCategoriaModalProps) {
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'category' | 'cost-center'>('category')
  const [categoryForm, setCategoryForm] = useState<CategoryForm>({
    name: '',
    description: '',
    is_active: true
  })
  const [costCenters, setCostCenters] = useState<CostCenter[]>([
    { id: '1', name: 'Frota', description: 'Gastos relacionados à frota de veículos' },
    { id: '2', name: 'Administrativo', description: 'Despesas administrativas gerais' },
    { id: '3', name: 'Operacional', description: 'Custos operacionais do dia a dia' }
  ])
  const [newCostCenter, setNewCostCenter] = useState({ name: '', description: '' })

  const handleCategoryInputChange = (field: keyof CategoryForm, value: string | boolean) => {
    setCategoryForm(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSaveCategory = async () => {
    try {
      setLoading(true)
      
      if (!categoryForm.name) {
        toast.error('Por favor, preencha os campos obrigatórios')
        return
      }

      const response = await api.post('/api/v1/financeiro/transaction-types', {
        name: categoryForm.name,
        description: categoryForm.description,
        is_active: categoryForm.is_active
      })
      if (response.status >= 400) {
        throw new Error(response.data?.message || 'Failed to create category')
      }
      
      toast.success('Categoria criada com sucesso!')
      
      // Reset form
      setCategoryForm({
        name: '',
        description: '',
        is_active: true
      })
      
      onSuccess?.()
    } catch (error) {
      console.error('Erro ao criar categoria:', error)
      toast.error('Erro ao criar categoria')
    } finally {
      setLoading(false)
    }
  }

  const handleAddCostCenter = () => {
    if (!newCostCenter.name) {
      toast.error('Nome do centro de custo é obrigatório')
      return
    }

    const newCenter: CostCenter = {
      id: Date.now().toString(),
      name: newCostCenter.name,
      description: newCostCenter.description
    }

    setCostCenters(prev => [...prev, newCenter])
    setNewCostCenter({ name: '', description: '' })
    toast.success('Centro de custo adicionado!')
  }

  const handleRemoveCostCenter = (id: string) => {
    setCostCenters(prev => prev.filter(center => center.id !== id))
    toast.success('Centro de custo removido!')
  }

  const handleSaveCostCenters = async () => {
    try {
      setLoading(true)
      
      // Simular salvamento (integrar com API real)
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      toast.success('Centros de custo salvos com sucesso!')
      onSuccess?.()
    } catch (error) {
      console.error('Erro ao salvar centros de custo:', error)
      toast.error('Erro ao salvar centros de custo')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setCategoryForm({
      name: '',
      description: '',
      is_active: true
    })
    setNewCostCenter({ name: '', description: '' })
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] p-0 bg-white rounded-2xl overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-[#333333]">
              Gerenciar Categorias e Centros de Custo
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

        {/* Tabs */}
        <div className="px-6 pt-4">
          <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
            <Button
              variant="ghost"
              className={`flex-1 rounded-md py-2 px-3 text-sm font-medium transition-colors ${
                activeTab === 'category'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
              onClick={() => setActiveTab('category')}
            >
              Categorias
            </Button>
            <Button
              variant="ghost"
              className={`flex-1 rounded-md py-2 px-3 text-sm font-medium transition-colors ${
                activeTab === 'cost-center'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
              onClick={() => setActiveTab('cost-center')}
            >
              Centros de Custo
            </Button>
          </div>
        </div>

                    <div className="px-6 pb-6 overflow-y-auto max-h-[calc(90vh-160px)] scrollbar-hide">
          {activeTab === 'category' ? (
            <div className="space-y-6 pt-4">
              {/* Formulário de Categoria */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-[#333333]">
                    Nome da Categoria *
                  </Label>
                  <Input
                    type="text"
                    placeholder="Ex: Marketing, Combustível, etc."
                    value={categoryForm.name}
                    onChange={(e) => handleCategoryInputChange('name', e.target.value)}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-[#333333]">
                    Status
                  </Label>
                  <Select
                    value={categoryForm.is_active ? 'Ativo' : 'Inativo'}
                    onValueChange={(value) => handleCategoryInputChange('is_active', value === 'Ativo')}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Ativo">Ativo</SelectItem>
                      <SelectItem value="Inativo">Inativo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Removed color picker section */}

              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#333333]">
                  Descrição
                </Label>
                <Textarea
                  placeholder="Descreva esta categoria..."
                  value={categoryForm.description}
                  onChange={(e) => handleCategoryInputChange('description', e.target.value)}
                  className="w-full min-h-[80px]"
                />
              </div>

              <Button
                onClick={handleSaveCategory}
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#FF0000] hover:bg-[#CC0000] text-white"
              >
                {loading ? "Salvando..." : "Criar Categoria"}
              </Button>
            </div>
          ) : (
            <div className="space-y-6 pt-4">
              {/* Adicionar Novo Centro de Custo */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-sm font-medium text-[#333333] mb-3">
                  Adicionar Novo Centro de Custo
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Input
                    type="text"
                    placeholder="Nome do centro de custo"
                    value={newCostCenter.name}
                    onChange={(e) => setNewCostCenter(prev => ({ ...prev, name: e.target.value }))}
                  />
                  <Input
                    type="text"
                    placeholder="Descrição (opcional)"
                    value={newCostCenter.description}
                    onChange={(e) => setNewCostCenter(prev => ({ ...prev, description: e.target.value }))}
                  />
                  <Button
                    onClick={handleAddCostCenter}
                    className="bg-blue-500 hover:bg-blue-600 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar
                  </Button>
                </div>
              </div>

              {/* Lista de Centros de Custo */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-[#333333]">
                  Centros de Custo Existentes
                </h3>
                {costCenters.map((center) => (
                  <div key={center.id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-gray-900">{center.name}</h4>
                      {center.description && (
                        <p className="text-xs text-gray-600 mt-1">{center.description}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveCostCenter(center.id)}
                      className="text-red-600 hover:text-red-800 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <Button
                onClick={handleSaveCostCenters}
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#FF0000] hover:bg-[#CC0000] text-white"
              >
                {loading ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </div>
          )}
        </div>

        {/* Botão Cancelar */}
        <div className="px-6 pb-6">
          <Button
            variant="outline"
            onClick={handleCancel}
            className="w-full h-11 rounded-xl border-2 hover:bg-gray-50"
            disabled={loading}
          >
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
